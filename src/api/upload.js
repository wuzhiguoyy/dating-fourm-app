import { api } from './index.js';
import { friendlyErrorMessage } from '../utils/errors.js';
import { store } from '../store/index.js';
import { API_BASE, UPLOAD_API_BASE, UPLOAD_API_TOKEN } from './config.js';
import { trimToLength } from '../utils/bytes.js';

const SINGLE_VIDEO_MAX = 30 * 1024 * 1024;
const VIDEO_MAX = 2 * 1024 * 1024 * 1024;
const MULTIPART_CONCURRENCY = 3;
const LONG_UPLOAD_TIMEOUT = 30 * 60 * 1000;
let pythonTokenPromise = null;

function pythonAccessToken() {
  if (UPLOAD_API_TOKEN) return Promise.resolve(UPLOAD_API_TOKEN);
  // 本地 Vite /upload-api 同源代理在服务端注入 token，浏览器不需要向 Java 取 token。
  if (UPLOAD_API_BASE.startsWith('/')) return Promise.resolve('');
  if (!pythonTokenPromise) {
    pythonTokenPromise = api.media.getPythonUploadToken()
      .then(result => (typeof result === 'string' ? result : result?.token) || '')
      .catch(error => {
        pythonTokenPromise = null;
        if (error?.code === 'PYTHON_UPLOAD_UNAVAILABLE') return '';
        throw error;
      });
  }
  return pythonTokenPromise;
}

function pythonTargetPath(purpose, extension) {
  const rawUser = store.user?.userId == null ? '0' : String(store.user.userId);
  const user = rawUser.replace(/[^0-9A-Za-z_-]/g, '') || '0';
  let suffix = '';
  try {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
      suffix = globalThis.crypto.randomUUID().replace(/-/g, '');
    }
  } catch (_) {}
  if (!suffix) suffix = Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  return 'media/' + String(purpose).toLowerCase() + '/' + user + '/' + suffix + '.' + extension;
}

async function pythonRequest(path, options = {}) {
  const token = await pythonAccessToken();
  const {
    method = 'GET', body, headers = {}, timeout = 30000,
    fallback = '上传服务暂时不可用，请稍后再试'
  } = options;
  return new Promise((resolve, reject) => {
    const requestHeaders = { Accept: 'application/json', ...headers };
    if (token) requestHeaders.Authorization = 'Bearer ' + token;
    let data;
    if (body !== undefined) {
      requestHeaders['Content-Type'] = 'application/json';
      data = JSON.stringify(body);
    }
    uni.request({
      url: UPLOAD_API_BASE + path, method, data, header: requestHeaders, timeout,
      success: result => {
        let payload = result.data;
        if (typeof payload === 'string') {
          try { payload = JSON.parse(payload); } catch (_) { payload = null; }
        }
        if (result.statusCode >= 200 && result.statusCode < 300) { resolve(payload); return; }
        const error = new Error(friendlyErrorMessage(payload?.message, fallback));
        error.code = payload?.code;
        error.status = result.statusCode;
        reject(error);
      },
      fail: error => reject(new Error(friendlyErrorMessage(error?.errMsg, '网络开小差了，请稍后再试')))
    });
  });
}

async function pythonPutPart(uploadId, partNumber, buffer) {
  const token = await pythonAccessToken();
  return new Promise((resolve, reject) => {
    const headers = { Accept: 'application/json', 'Content-Type': 'application/octet-stream' };
    if (token) headers.Authorization = 'Bearer ' + token;
    uni.request({
      url: UPLOAD_API_BASE + '/api/v1/uploads/' + encodeURIComponent(uploadId) + '/parts/' + partNumber,
      method: 'PUT', data: buffer, header: headers, timeout: LONG_UPLOAD_TIMEOUT,
      success: result => {
        let payload = result.data;
        if (typeof payload === 'string') {
          try { payload = JSON.parse(payload); } catch (_) { payload = null; }
        }
        if (result.statusCode >= 200 && result.statusCode < 300 && payload?.etag) {
          resolve(payload);
          return;
        }
        const error = new Error(friendlyErrorMessage(payload?.message, '上传没有成功，请重试'));
        error.code = payload?.code;
        error.status = result.statusCode;
        reject(error);
      },
      fail: error => reject(new Error(friendlyErrorMessage(error?.errMsg, '网络开小差了，请稍后再试')))
    });
  });
}

async function pythonUploadSession({ uploadId, purpose, mimeType, size, partSize, totalParts,
                                     uploadedParts, slice, onProgress = () => {} }) {
  const uploaded = new Set();
  const etags = new Map();
  for (const item of uploadedParts || []) {
    const number = Number(item?.partNumber);
    if (number >= 1 && number <= totalParts && item?.etag) {
      uploaded.add(number);
      etags.set(number, item.etag);
    }
  }
  let doneBytes = 0;
  for (const number of uploaded) doneBytes += partBytes(partSize, size, number);
  onProgress(Math.min(99, Math.round(doneBytes / size * 100)));

  const missing = [];
  for (let number = 1; number <= totalParts; number += 1) {
    if (!uploaded.has(number)) missing.push(number);
  }
  if (missing.length) {
    let next = 0;
    let failure = null;
    async function worker() {
      while (!failure) {
        const index = next++;
        if (index >= missing.length) return;
        const number = missing[index];
        const start = (number - 1) * partSize;
        const end = Math.min(size, start + partSize);
        try {
          const buffer = await slice(start, end);
          if (!buffer || buffer.byteLength !== end - start) {
            throw new Error('视频读取失败，请重新选择');
          }
          const result = await pythonPutPart(uploadId, number, buffer);
          if (Number(result.partNumber) !== number || !result.etag) {
            throw new Error('上传没有成功，请重试');
          }
          uploaded.add(number);
          etags.set(number, result.etag);
          doneBytes += buffer.byteLength;
          onProgress(Math.min(99, Math.round(doneBytes / size * 100)));
        } catch (error) {
          failure = error;
          return;
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(MULTIPART_CONCURRENCY, missing.length) }, worker));
    if (failure) throw failure;
  }

  const parts = [];
  for (let number = 1; number <= totalParts; number += 1) {
    const etag = etags.get(number);
    if (!etag) throw new Error('上传缺少分片，请重试');
    parts.push({ partNumber: number, etag });
  }
  const completed = await pythonRequest('/api/v1/uploads/' + encodeURIComponent(uploadId) + '/complete', {
    method: 'POST', body: { parts }, timeout: LONG_UPLOAD_TIMEOUT,
    fallback: '完成上传没有成功，请稍后重试'
  });
  const media = await api.media.confirmPythonUpload({ uploadId, purpose });
  if (!media?.mediaId) throw new Error('上传已合并，确认媒体没有成功，请稍后重试');
  onProgress(100);
  return media;
}

async function pythonUploadImage({ purpose, mimeType, buffer }) {
  const extension = mimeType === 'image/png' ? 'png' : (mimeType === 'image/webp' ? 'webp' : 'jpg');
  const targetPath = pythonTargetPath(purpose, extension);
  const created = await pythonRequest('/api/v1/uploads', {
    method: 'POST',
    body: {
      targetPath,
      sizeBytes: buffer.byteLength,
      contentType: mimeType,
      overwrite: false
    },
    fallback: '图片上传初始化失败，请重试'
  });
  return pythonUploadSession({
    uploadId: created.uploadId,
    purpose,
    mimeType,
    size: buffer.byteLength,
    partSize: Number(created.partSizeBytes),
    totalParts: Number(created.totalParts),
    uploadedParts: [],
    slice: async (start, end) => buffer.slice(start, end)
  });
}

async function pythonUploadVideo(selection, purpose, source, size, mimeType, filename, onProgress) {
  const resumeKey = videoResumeKey({ ...selection, size });
  let saved = null;
  try { saved = uni.getStorageSync(resumeKey); } catch (_) { saved = null; }

  let session = null;
  const savedId = typeof saved?.uploadId === 'string' ? saved.uploadId : '';
  if (savedId) {
    try {
      const status = await pythonRequest('/api/v1/uploads/' + encodeURIComponent(savedId), {
        fallback: '读取上传进度失败，请稍后重试'
      });
      if (status?.status === 'UPLOADING') {
        session = {
          uploadId: status.uploadId,
          partSize: Number(status.partSizeBytes),
          totalParts: Number(status.totalParts),
          uploadedParts: status.uploadedParts || []
        };
      } else if (['PENDING_SYNC', 'SYNCING', 'COMPLETED'].includes(status?.status)) {
        const media = await api.media.confirmPythonUpload({ uploadId: savedId, purpose });
        if (!media?.mediaId) throw new Error('视频上传已完成，但媒体确认没有成功，请稍后重试');
        media.resumeKey = resumeKey;
        onProgress(100);
        return media;
      } else if (status?.status === 'COMPLETING') {
        throw new Error('视频正在合并，请稍后重试');
      } else {
        clearVideoUploadResume(resumeKey);
      }
    } catch (error) {
      if (error.status === 404 || error.status === 400 || error.status === 410
          || error.code === 'UPLOAD_NOT_FOUND' || error.code === 'UPLOAD_CANCELLED'
          || error.code === 'UPLOAD_EXPIRED') {
        clearVideoUploadResume(resumeKey);
      } else {
        throw error;
      }
    }
  }

  if (!session) {
    const extension = videoExtension(mimeType);
    const targetPath = pythonTargetPath(purpose, extension);
    const created = await pythonRequest('/api/v1/uploads', {
      method: 'POST',
      body: { targetPath, sizeBytes: size, contentType: mimeType, overwrite: false },
      fallback: '视频上传初始化失败，请重试'
    });
    session = {
      uploadId: created.uploadId,
      partSize: Number(created.partSizeBytes),
      totalParts: Number(created.totalParts),
      uploadedParts: []
    };
    uni.setStorageSync(resumeKey, {
      mediaId: created.uploadId, uploadId: created.uploadId, createdAt: Date.now()
    });
  }

  const media = await pythonUploadSession({
    uploadId: session.uploadId,
    purpose,
    mimeType,
    size,
    partSize: session.partSize,
    totalParts: session.totalParts,
    uploadedParts: session.uploadedParts,
    slice: start => source.slice(start, Math.min(size, start + session.partSize)),
    onProgress
  });
  media.resumeKey = resumeKey;
  return media;
}

function imageMime(selection) {
  const explicit = selection.type || selection.mimeType;
  if (explicit && String(explicit).startsWith('image/')) return String(explicit).split(';')[0];
  const name = String(selection.name || selection.path || '').toLowerCase();
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

function dataUrlToBuffer(dataUrl) {
  const comma = dataUrl.indexOf(',');
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

async function readImageBuffer(selection) {
  // #ifdef H5
  try {
    if (selection.file && typeof selection.file.arrayBuffer === 'function') return await selection.file.arrayBuffer();
    const response = await fetch(selection.path);
    if (!response.ok) throw new Error('图片读取失败，请重新选择');
    return await response.arrayBuffer();
  } catch (_) { throw new Error('图片读取失败，请重新选择'); }
  // #endif
  // #ifdef APP-PLUS
  return new Promise((resolve, reject) => {
    plus.io.resolveLocalFileSystemURL(selection.path, entry => {
      entry.file(file => {
        const reader = new plus.io.FileReader();
        reader.onloadend = event => {
          try { resolve(dataUrlToBuffer(event.target.result)); }
          catch (_) { reject(new Error('图片读取失败，请重新选择')); }
        };
        reader.onerror = () => reject(new Error('图片读取失败，请重新选择'));
        reader.readAsDataURL(file);
      }, () => reject(new Error('图片读取失败，请重新选择')));
    }, () => reject(new Error('图片读取失败，请重新选择')));
  });
  // #endif
  // #ifdef MP-WEIXIN
  return new Promise((resolve, reject) => {
    uni.getFileSystemManager().readFile({
      filePath: selection.path,
      success: result => resolve(result.data),
      fail: () => reject(new Error('图片读取失败，请重新选择'))
    });
  });
  // #endif
}

function uploadEndpoint(uploadUrl) {
  // #ifdef H5
  return '/upload?url=' + encodeURIComponent(uploadUrl);
  // #endif
  // #ifdef APP-PLUS
  return uploadUrl;
  // #endif
  // #ifdef MP-WEIXIN
  return API_BASE + '/upload?url=' + encodeURIComponent(uploadUrl);
  // #endif
}

function putBytes(uploadUrl, buffer, contentType, message = '上传没有成功，请重试') {
  return new Promise((resolve, reject) => {
    uni.request({
      url: uploadEndpoint(uploadUrl),
      method: 'PUT',
      data: buffer,
      header: { 'Content-Type': contentType },
      timeout: LONG_UPLOAD_TIMEOUT,
      success: result => {
        if (result.statusCode >= 200 && result.statusCode < 300) resolve();
        else reject(new Error(message));
      },
      fail: error => reject(new Error(friendlyErrorMessage(error?.errMsg, '网络开小差了，请稍后再试')))
    });
  });
}

function putImage(uploadUrl, buffer, contentType) {
  return putBytes(uploadUrl, buffer, contentType, '图片上传没有成功，请重试');
}

export async function uploadImage(selection, purpose = 'CHAT_IMAGE') {
  if (!selection || !selection.path) throw new Error('没有选择图片');
  if (Number(selection.size || 0) > 10 * 1024 * 1024) throw new Error('图片不能超过 10MB');
  const mimeType = imageMime(selection);
  const buffer = await readImageBuffer(selection);
  if (!buffer || !buffer.byteLength) throw new Error('图片读取失败，请重新选择');
  const extension = mimeType === 'image/png' ? 'png' : (mimeType === 'image/webp' ? 'webp' : 'jpg');
  const filename = selection.name || ('photo-' + Date.now() + '.' + extension);
  if (UPLOAD_API_BASE) {
    return pythonUploadImage({ purpose, mimeType, buffer });
  }
  const ticket = await api.media.createUploadTicket({
    purpose, filename, mimeType, sizeBytes: String(buffer.byteLength)
  });
  await putImage(ticket.uploadUrl, buffer, ticket.requiredContentType || mimeType);
  return api.media.confirmUpload({ mediaId: ticket.mediaId });
}

function videoMime(selection) {
  const explicit = selection.type || selection.mimeType;
  if (explicit === 'video/webm' || explicit === 'video/mp4') return explicit;
  const name = String(selection.name || selection.path || '').toLowerCase();
  return name.endsWith('.webm') ? 'video/webm' : 'video/mp4';
}

function videoExtension(mimeType) {
  return mimeType === 'video/webm' ? 'webm' : 'mp4';
}

async function openVideoSource(selection) {
  // #ifdef H5
  try {
    let blob = selection.file && typeof selection.file.slice === 'function' ? selection.file : null;
    if (!blob) {
      const response = await fetch(selection.path);
      if (!response.ok) throw new Error('视频读取失败，请重新选择');
      blob = await response.blob();
    }
    return {
      size: blob.size || Number(selection.size || 0),
      slice: async (start, end) => trimToLength(await blob.slice(start, end).arrayBuffer(), end - start)
    };
  } catch (_) { throw new Error('视频读取失败，请重新选择'); }
  // #endif
  // #ifdef APP-PLUS
  return new Promise((resolve, reject) => {
    plus.io.resolveLocalFileSystemURL(selection.path, entry => {
      entry.file(file => resolve({
        size: file.size || Number(selection.size || 0),
        slice: (start, end) => new Promise((done, fail) => {
          const reader = new plus.io.FileReader();
          reader.onloadend = event => {
            try { done(trimToLength(dataUrlToBuffer(event.target.result), end - start)); }
            catch (_) { fail(new Error('视频读取失败，请重新选择')); }
          };
          reader.onerror = () => fail(new Error('视频读取失败，请重新选择'));
          reader.readAsDataURL(file.slice(start, end));
        })
      }), () => reject(new Error('视频读取失败，请重新选择')));
    }, () => reject(new Error('视频读取失败，请重新选择')));
  });
  // #endif
  // #ifdef MP-WEIXIN
  return new Promise((resolve, reject) => {
    uni.getFileSystemManager().readFile({
      filePath: selection.path,
      success: result => {
        const buffer = result.data;
        resolve({
          size: buffer.byteLength || Number(selection.size || 0),
          slice: async (start, end) => trimToLength(buffer.slice(start, end), end - start)
        });
      },
      fail: () => reject(new Error('视频读取失败，请重新选择'))
    });
  });
  // #endif
}

export function videoResumeKey(selection) {
  const owner = store.user?.userId == null ? '' : String(store.user.userId);
  const fingerprint = [selection.name || '', Number(selection.size || 0), Number(selection.duration || 0)].join('|');
  return 'soulmdo:video-upload:' + owner + ':' + encodeURIComponent(fingerprint);
}

export function clearVideoUploadResume(resumeKey) {
  if (!resumeKey) return;
  try { uni.removeStorageSync(resumeKey); } catch (_) {}
}

export function hasPendingVideoUpload(resumeKey) {
  if (!resumeKey) return false;
  try { const saved = uni.getStorageSync(resumeKey); return Boolean(saved && saved.mediaId); } catch (_) { return false; }
}

function partBytes(partSize, size, number) {
  return Math.max(0, Math.min(partSize, size - (number - 1) * partSize));
}

export async function uploadVideo(selection, purpose = 'MOMENT_VIDEO', onProgress = () => {}) {
  if (!selection || !selection.path) throw new Error('没有选择视频');
  const mimeType = videoMime(selection);
  const filename = selection.name || ('video-' + Date.now() + '.' + videoExtension(mimeType));
  const source = await openVideoSource(selection);
  const size = Number(source.size || selection.size || 0);
  if (!size) throw new Error('视频读取失败，请重新选择');
    if (size > VIDEO_MAX) throw new Error('视频不能超过 2GB');
  onProgress(0);

  if (UPLOAD_API_BASE) {
    return pythonUploadVideo(selection, purpose, source, size, mimeType, filename, onProgress);
  }

  if (size <= SINGLE_VIDEO_MAX) {
    const ticket = await api.media.createUploadTicket({ purpose, filename, mimeType, sizeBytes: String(size) });
    const buffer = await source.slice(0, size);
    await putBytes(ticket.uploadUrl, buffer, ticket.requiredContentType || mimeType, '视频上传没有成功，请重试');
    const media = await api.media.confirmUpload({ mediaId: ticket.mediaId });
    onProgress(100);
    return media;
  }

  const resumeKey = videoResumeKey({ ...selection, size });
  let mediaId = '';
  let partSize = 0;
  let totalParts = 0;
  let uploaded = new Set();
  let saved = null;
  try { saved = uni.getStorageSync(resumeKey); } catch (_) { saved = null; }
  if (saved && saved.mediaId) {
    try {
      const status = await api.media.getMultipartUploadStatus(saved.mediaId);
      if (status.status === 'ACTIVE') {
        const media = await api.media.confirmUpload({ mediaId: saved.mediaId });
        media.resumeKey = resumeKey;
        onProgress(100);
        return media;
      }
      if (status.status === 'PENDING') {
        mediaId = saved.mediaId;
        partSize = Number(status.partSizeBytes);
        totalParts = Number(status.totalParts);
        uploaded = new Set((status.uploadedPartNumbers || []).map(Number));
      }
    } catch (error) {
      if (error.status === 400 || error.status === 404 || error.code === 'UPLOAD_TICKET_INVALID') {
        clearVideoUploadResume(resumeKey);
      } else { throw error; }
    }
  }
  if (!mediaId) {
    const created = await api.media.createMultipartUpload({ purpose, filename, mimeType, sizeBytes: String(size) });
    mediaId = created.mediaId;
    partSize = Number(created.partSizeBytes);
    totalParts = Number(created.totalParts);
    uploaded = new Set();
    uni.setStorageSync(resumeKey, { mediaId, createdAt: Date.now() });
  }

  let doneBytes = 0;
  for (const number of uploaded) doneBytes += partBytes(partSize, size, number);
  onProgress(Math.min(99, Math.round(doneBytes / size * 100)));
  const missing = [];
  for (let number = 1; number <= totalParts; number += 1) if (!uploaded.has(number)) missing.push(number);
  if (missing.length) {
    let next = 0;
    let failure = null;
    async function worker() {
      while (!failure) {
        const index = next++;
        if (index >= missing.length) return;
        const number = missing[index];
        const start = (number - 1) * partSize;
        const end = Math.min(size, start + partSize);
        try {
          const { parts } = await api.media.presignMultipartParts(mediaId, { partNumbers: [number] });
          const part = parts.find(item => Number(item.partNumber) === number);
          if (!part?.url) throw new Error('视频上传没有成功，请重试');
          const buffer = await source.slice(start, end);
          await putBytes(part.url, buffer, mimeType, '视频上传没有成功，请重试');
          uploaded.add(number);
          doneBytes += buffer.byteLength;
          onProgress(Math.min(99, Math.round(doneBytes / size * 100)));
        } catch (error) {
          failure = error;
          return;
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(MULTIPART_CONCURRENCY, missing.length) }, worker));
    if (failure) throw failure;
  }
  const media = await api.media.completeMultipartUpload(mediaId);
  media.resumeKey = resumeKey;
  onProgress(100);
  return media;
}

import { api } from './index.js';
import { friendlyErrorMessage } from '../utils/errors.js';
import { store } from '../store/index.js';
import { API_BASE } from './config.js';

const SINGLE_VIDEO_MAX = 30 * 1024 * 1024;
const VIDEO_MAX = 50 * 1024 * 1024;
const MULTIPART_CONCURRENCY = 3;
const LONG_UPLOAD_TIMEOUT = 30 * 60 * 1000;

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
      slice: async (start, end) => (await blob.slice(start, end).arrayBuffer())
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
            try { done(dataUrlToBuffer(event.target.result)); }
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
          slice: async (start, end) => buffer.slice(start, end)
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
  if (size > VIDEO_MAX) throw new Error('视频不能超过 50MB');
  onProgress(0);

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

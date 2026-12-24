import { store, clearSession } from '../store/index.js';
import { friendlyErrorMessage } from '../utils/errors.js';
import { API_BASE } from './config.js';
import {
  CLIENT_PUBLIC_KEY_HEADER,
  decryptResponsePayload,
  encryptRequestBody,
  getClientPublicKeyHeader,
  isEncryptedPayload,
  resetServerKey
} from './crypto.js';

const REFRESH_KEY = 'soulmdo:refresh_token';
let refreshing = null;

function queryString(query) {
  if (!query) return '';
  const pairs = Object.entries(query)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => encodeURIComponent(key) + '=' + encodeURIComponent(String(value)));
  return pairs.length ? '?' + pairs.join('&') : '';
}

function parsePayload(data) {
  if (typeof data === 'string') {
    try { return JSON.parse(data); } catch (_) { return null; }
  }
  return data ?? null;
}

function requestCookie(path) {
  let cookie = '';
  // #ifdef APP-PLUS
  if (path.startsWith('/v1/auth/')) {
    const value = uni.getStorageSync(REFRESH_KEY);
    if (value) cookie = 'refresh_token=' + value;
  }
  // #endif
  // #ifdef MP-WEIXIN
  if (path.startsWith('/v1/auth/')) {
    const value = uni.getStorageSync(REFRESH_KEY);
    if (value) cookie = 'refresh_token=' + value;
  }
  // #endif
  return cookie;
}

function captureRefreshCookie(response) {
  // #ifdef APP-PLUS
  const header = response.header || {};
  const headerValue = header['set-cookie'] || header['Set-Cookie'];
  const pieces = [];
  if (response.cookies) {
    if (Array.isArray(response.cookies)) pieces.push(...response.cookies.map(String));
    else pieces.push(...String(response.cookies).split(/,/));
  }
  if (Array.isArray(headerValue)) pieces.push(...headerValue.map(String));
  else if (headerValue) pieces.push(String(headerValue));
  const raw = pieces.join('; ');
  const match = raw.match(/(?:^|[;,])\s*refresh_token=([^;,]*)/i);
  if (match) {
    if (match[1]) uni.setStorageSync(REFRESH_KEY, match[1]);
    else uni.removeStorageSync(REFRESH_KEY);
  }
  // #endif
  // #ifdef MP-WEIXIN
  const headerMp = response.header || {};
  const headerValueMp = headerMp['set-cookie'] || headerMp['Set-Cookie'];
  const piecesMp = [];
  if (response.cookies) {
    if (Array.isArray(response.cookies)) piecesMp.push(...response.cookies.map(String));
    else piecesMp.push(...String(response.cookies).split(/,/));
  }
  if (Array.isArray(headerValueMp)) piecesMp.push(...headerValueMp.map(String));
  else if (headerValueMp) piecesMp.push(String(headerValueMp));
  const rawMp = piecesMp.join('; ');
  const matchMp = rawMp.match(/(?:^|[;,])\s*refresh_token=([^;,]*)/i);
  if (matchMp) {
    if (matchMp[1]) uni.setStorageSync(REFRESH_KEY, matchMp[1]);
    else uni.removeStorageSync(REFRESH_KEY);
  }
  // #endif
}

function nativeRequest(url, method, header, data) {
  return new Promise((resolve, reject) => {
    uni.request({
      url, method, header, data, timeout: 30000, withCredentials: true,
      success: resolve,
      fail: error => reject(new Error(friendlyErrorMessage(error?.errMsg, '网络开小差了，请稍后再试')))
    });
  });
}

async function send(path, options = {}) {
  const { method = 'GET', body, query, skipRefresh = false, skipCryptoRetry = false } = options;
  const headers = { Accept: 'application/json' };
  let encryptedBody;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    encryptedBody = await encryptRequestBody(body);
  }
  try { headers[CLIENT_PUBLIC_KEY_HEADER] = await getClientPublicKeyHeader(); }
  catch (_) { throw new Error('页面加载失败，请刷新后重试'); }
  if (store.token) headers.Authorization = 'Bearer ' + store.token;
  const cookie = requestCookie(path);
  if (cookie) headers.Cookie = cookie;

  const response = await nativeRequest(API_BASE + '/api' + path + queryString(query), method, headers, encryptedBody);
  captureRefreshCookie(response);
  let payload = parsePayload(response.data);
  if (isEncryptedPayload(payload)) {
    try { payload = await decryptResponsePayload(payload); }
    catch (_) { throw new Error('暂时无法连接，请稍后重试'); }
  }
  if (payload?.code === 'CRYPTO_KEY_MISMATCH' && !skipCryptoRetry) {
    resetServerKey();
    return send(path, { ...options, skipCryptoRetry: true });
  }
  if (response.statusCode === 401 && !skipRefresh && store.token && !path.startsWith('/v1/auth/refresh')) {
    try {
      await refreshAccess();
      return send(path, { ...options, skipRefresh: true });
    } catch (refreshError) {
      if (refreshError?.status !== 401 && refreshError?.status !== 403) throw refreshError;
    }
  }
  if (response.statusCode < 200 || response.statusCode >= 300 || !payload || (payload.code && payload.code !== 'OK')) {
    const error = new Error(friendlyErrorMessage(payload?.message, '操作未成功，请稍后再试'));
    error.code = payload?.code;
    error.status = response.statusCode;
    if (response.statusCode === 401) clearSession();
    throw error;
  }
  return payload.data;
}

export async function refreshAccess() {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    const data = await send('/v1/auth/refresh', { method: 'POST', body: {}, skipRefresh: true });
    if (!data?.accessToken) throw new Error('登录状态已失效');
    store.token = data.accessToken;
    return store.token;
  })();
  try { return await refreshing; } finally { refreshing = null; }
}

export function request(path, options) {
  return send(path, options);
}

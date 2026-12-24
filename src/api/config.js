let base = import.meta.env?.VITE_API_BASE || '';

// #ifdef APP-PLUS
if (!base) base = 'https://m.soulmdo.com';
// #endif
// #ifdef MP-WEIXIN
if (!base) base = 'https://m.soulmdo.com';
// #endif

export const API_BASE = base.replace(/\/+$/, '');

// H5 开发模式走 Vite 的同源 /upload-api 代理到本地 Python；线上构建走 oss；
// App 原生端走线上 oss。可用 VITE_UPLOAD_API_BASE 显式覆盖。
// 上传完成后经 Java /api/v1/media/python-uploads/confirm 桥接成数字 mediaId。
let uploadBase = import.meta.env?.VITE_UPLOAD_API_BASE || '';
// #ifdef H5
if (!uploadBase) uploadBase = import.meta.env?.DEV ? '/upload-api' : 'https://oss.soulmdo.com';
// #endif
// #ifdef APP-PLUS
if (!uploadBase) uploadBase = 'https://oss.soulmdo.com';
// #endif
export const UPLOAD_API_BASE = uploadBase.replace(/\/+$/, '');
export const UPLOAD_API_TOKEN = import.meta.env?.VITE_UPLOAD_API_TOKEN || '';

// Google Cloud → OAuth 2.0 客户端 ID → Web 应用类型。
// 这是公开的 serverClientId（ID Token 的 audience），不是 Client Secret。
export const GOOGLE_WEB_CLIENT_ID = '509117265154-th8ag6lt70mt2ijdu6cks1fjtunj1poh.apps.googleusercontent.com';

export function apiUrl(path) {
  return API_BASE + '/api' + path;
}

let base = import.meta.env?.VITE_API_BASE || '';

// #ifdef APP-PLUS
if (!base) base = 'https://m.soulmdo.com';
// #endif
// #ifdef MP-WEIXIN
if (!base) base = 'https://m.soulmdo.com';
// #endif

export const API_BASE = base.replace(/\/+$/, '');

// 可选：设置 VITE_UPLOAD_API_BASE 后走 Singapore Python 上传服务。
// 未设置时走原 Java /api/v1/media 老链路，直到 Java 接入 Python uploadId。
let uploadBase = import.meta.env?.VITE_UPLOAD_API_BASE || '';
export const UPLOAD_API_BASE = uploadBase.replace(/\/+$/, '');
export const UPLOAD_API_TOKEN = import.meta.env?.VITE_UPLOAD_API_TOKEN || '';

// Google Cloud → OAuth 2.0 客户端 ID → Web 应用类型。
// 这是公开的 serverClientId（ID Token 的 audience），不是 Client Secret。
export const GOOGLE_WEB_CLIENT_ID = '509117265154-th8ag6lt70mt2ijdu6cks1fjtunj1poh.apps.googleusercontent.com';

export function apiUrl(path) {
  return API_BASE + '/api' + path;
}

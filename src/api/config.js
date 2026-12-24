let base = import.meta.env?.VITE_API_BASE || '';

// #ifdef APP-PLUS
if (!base) base = 'https://m.soulmdo.com';
// #endif
// #ifdef MP-WEIXIN
if (!base) base = 'https://m.soulmdo.com';
// #endif

export const API_BASE = base.replace(/\/+$/, '');

// Google Cloud → OAuth 2.0 客户端 ID → Web 应用类型。
// 这是公开的 serverClientId（ID Token 的 audience），不是 Client Secret。
export const GOOGLE_WEB_CLIENT_ID = '509117265154-th8ag6lt70mt2ijdu6cks1fjtunj1poh.apps.googleusercontent.com';

export function apiUrl(path) {
  return API_BASE + '/api' + path;
}

import { i18n } from '../i18n/index.js';

export function timeAgo(value) {
  if (!value) return '';
  const time = new Date(typeof value === 'string' && value.includes(' ') ? value.replace(' ', 'T') + 'Z' : value).getTime();
  if (!Number.isFinite(time)) return '';
  const seconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
  const t = i18n.global.t;
  if (seconds < 60) return t('刚刚');
  if (seconds < 3600) return t('{minutes} 分钟前', { minutes: Math.floor(seconds / 60) });
  if (seconds < 86400) return t('{hours} 小时前', { hours: Math.floor(seconds / 3600) });
  if (seconds < 86400 * 30) return t('{days} 天前', { days: Math.floor(seconds / 86400) });
  const date = new Date(time);
  return t('{month} 月 {day} 日', { month: date.getMonth() + 1, day: date.getDate() });
}

export function compactNumber(value) {
  const number = Number(value || 0);
  if (number >= 10000) return (number / 10000).toFixed(1).replace(/\.0$/, '') + 'w';
  if (number >= 1000) return (number / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(number);
}

export function userAvatar(user) {
  return user?.avatarUrl || '';
}

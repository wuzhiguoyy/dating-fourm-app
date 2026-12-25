import { createI18n } from 'vue-i18n';
import zhHans from '../locale/zh-Hans.json';
import zhHant from '../locale/zh-Hant.json';
import en from '../locale/en.json';
import { prepareMessages } from './prepareMessages.js';

export const LANGUAGE_OPTIONS = [
  { value: 'zh-Hans', label: '简体中文', formatLocale: 'zh-CN' },
  { value: 'zh-Hant', label: '繁體中文', formatLocale: 'zh-TW' },
  { value: 'en', label: 'English', formatLocale: 'en-US' }
];

const STORAGE_KEY = 'soulmdo:locale';
const SUPPORTED = LANGUAGE_OPTIONS.map(option => option.value);

function normalizeLocale(value) {
  const raw = String(value || '').replace('_', '-').toLowerCase();
  if (raw.startsWith('zh')) return /(hans|cn|sg)/.test(raw) ? 'zh-Hans' : 'zh-Hant';
  if (raw.startsWith('en')) return 'en';
  return '';
}

function initialLocale() {
  let saved = '';
  try { saved = uni.getStorageSync(STORAGE_KEY) || ''; } catch (_) {}
  if (SUPPORTED.includes(saved)) return saved;
  let device = '';
  try { device = uni.getLocale ? uni.getLocale() : ''; } catch (_) {}
  return normalizeLocale(device) || 'en';
}

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale(),
  fallbackLocale: 'zh-Hans',
  messages: {
    'zh-Hans': prepareMessages(zhHans),
    'zh-Hant': prepareMessages(zhHant),
    en: prepareMessages(en)
  },
  globalInjection: true,
  missingWarn: false,
  fallbackWarn: false
});

export function currentLocale() {
  return i18n.global.locale.value;
}

export function languageLabel(value) {
  return LANGUAGE_OPTIONS.find(option => option.value === value)?.label || value;
}

export function syncTabBar() {
  const keys = ['tabs.discover', 'tabs.moments', 'tabs.messages', 'tabs.me'];
  keys.forEach((key, index) => {
    uni.setTabBarItem({ index, text: i18n.global.t(key), fail() {} });
  });
}

export function applyLocale(value) {
  const next = SUPPORTED.includes(value) ? value : 'en';
  i18n.global.locale.value = next;
  try { uni.setLocale(next); } catch (_) {}
  try { uni.setStorageSync(STORAGE_KEY, next); } catch (_) {}
  syncTabBar();
  return next;
}

export function deviceTimeZone() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone) return zone;
  } catch (_) {}
  return 'UTC';
}

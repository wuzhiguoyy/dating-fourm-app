import { reactive } from 'vue';

export const store = reactive({
  token: '',
  user: null,
  unread: 0,
  bootError: ''
});

const SESSION_KEY = 'soulmdo:session';
const REFRESH_KEY = 'soulmdo:refresh_token';

export function setLogin(data) {
  if (!data?.accessToken) throw new Error('登录没有成功，请重试');
  store.token = data.accessToken;
  store.user = data.currentUser || null;
  store.bootError = '';
  uni.setStorageSync(SESSION_KEY, '1');
}

export function clearSession() {
  store.token = '';
  store.user = null;
  store.unread = 0;
  uni.removeStorageSync(SESSION_KEY);
  uni.removeStorageSync(REFRESH_KEY);
}

export function hasSession() {
  return uni.getStorageSync(SESSION_KEY) === '1';
}

export function toast(message) {
  uni.showToast({ title: String(message || '').slice(0, 60), icon: 'none', duration: 2200 });
}

import { GOOGLE_WEB_CLIENT_ID } from '../api/config.js';
// #ifdef APP-PLUS
import { signInWithGoogle } from '@/uni_modules/soulmdo-google-auth';
// #endif

export const GOOGLE_AUTH_CANCELLED = 1008;

const GOOGLE_AUTH_ERROR_KEYS = {
  1001: 'Google 登录配置不完整，请联系开发者',
  1002: '当前设备不支持 Google 登录',
  1003: '登录页面尚未准备好，请稍后重试',
  1004: 'Google 登录正在进行，请稍候',
  1005: '设备缺少 Google Play 服务',
  1006: '请更新 Google Play 服务后重试',
  1007: '未找到可用的 Google 账号，请先在系统设置中添加 Google 账号',
  1008: '已取消 Google 登录',
  1009: 'Google 登录配置异常，请检查 Web Client ID 与 Android 包名、签名 SHA-1',
  1010: 'Google 返回的登录凭据无效，请重试',
  1099: 'Google 登录没有成功，请稍后再试'
};

// 只在 App 的 Android 运行环境返回 true；页面还必须用 #ifdef APP-PLUS 隔离原生调用。
export function isAndroidGoogleAvailable() {
  let available = false;
  // #ifdef APP-PLUS
  try {
    available = uni.getSystemInfoSync().platform === 'android';
  } catch (_) {}
  // #endif
  return available;
}

// 把插件回调封装为 Promise。插件只返回原始 idToken，绝不在这里持久化或打印它。
export function signInWithGoogleApp() {
  return new Promise((resolve, reject) => {
    // #ifdef APP-PLUS
    if (!isAndroidGoogleAvailable()) {
      reject({ errCode: 1002, errMsg: 'Google 原生登录仅支持 Android App' });
      return;
    }
    try {
      signInWithGoogle({
        serverClientId: GOOGLE_WEB_CLIENT_ID,
        success: res => resolve(res),
        fail: err => reject(err)
      });
    } catch (_) {
      reject({ errCode: 1099, errMsg: 'Google 登录失败，请稍后重试' });
    }
    // #endif
    // #ifndef APP-PLUS
    reject({ errCode: 1002, errMsg: 'Google 原生登录仅支持 Android App' });
    // #endif
  });
}

export function googleAuthErrorMessage(error, translate) {
  const key = GOOGLE_AUTH_ERROR_KEYS[error && error.errCode]
    || 'Google 登录没有成功，请稍后再试';
  return translate(key);
}

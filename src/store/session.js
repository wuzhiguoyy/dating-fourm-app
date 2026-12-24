import { store, clearSession, hasSession } from './index.js';
import { refreshAccess } from '../api/http.js';
import { api } from '../api/index.js';

let inFlight = null;

export function bootstrapSession() {
  if (inFlight) return inFlight;
  if (!hasSession()) return Promise.resolve({ ok: false, guest: true });
  inFlight = (async () => {
    try {
      await refreshAccess();
      const profile = await api.profile.getMyProfile();
      store.user = {
        userId: profile.userId,
        emailMasked: profile.emailMasked,
        nickname: profile.nickname,
        avatarUrl: profile.avatarUrl,
        onboardingCompleted: profile.onboardingCompleted
      };
      store.bootError = '';
      return { ok: true, profile };
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        clearSession();
        return { ok: false, expired: true };
      }
      store.bootError = '网络开小差了，请点重试';
      return { ok: false, network: true };
    }
  })().finally(() => { inFlight = null; });
  return inFlight;
}

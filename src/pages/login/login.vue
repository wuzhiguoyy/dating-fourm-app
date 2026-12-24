<template>
  <view class="auth-page">
    <view class="auth-head">
      <button class="back-btn" @tap="back">‹</button>
    </view>
    <text class="eyebrow">WELCOME BACK</text>
    <view class="auth-title">{{ $t('欢迎回来。') }}</view>
    <view class="auth-sub">{{ $t('用邮箱登录，继续你们的同频。') }}</view>

    <view class="field">
      <text class="field-label">{{ $t('邮箱') }}</text>
      <input class="input" v-model.trim="email" type="text" placeholder="your@email.com" cursor-spacing="20" />
    </view>
    <view class="field">
      <text class="field-label">{{ $t('密码') }}</text>
      <input class="input" v-model="password" password :placeholder="$t('输入密码')" cursor-spacing="20" @confirm="submit" />
    </view>
    <view v-if="error" class="form-error">{{ error }}</view>
    <button class="btn btn-primary btn-block" :disabled="loading || googleLoading" @tap="submit">{{ loading ? $t('正在登录…') : $t('登录') }}</button>
    <!-- #ifdef APP-PLUS -->
    <view v-if="googleAvailable" class="google-auth-block">
      <view class="auth-divider"><text>{{ $t('或') }}</text></view>
      <button class="btn btn-block google-btn" :disabled="loading || googleLoading" @tap="googleSubmit">
        <text class="google-g">G</text>
        <text>{{ googleLoading ? $t('正在打开 Google…') : $t('使用 Google 继续') }}</text>
      </button>
    </view>
    <!-- #endif -->
    <view class="auth-foot">{{ $t('还没有账号？') }}<text class="link" @tap="goRegister">{{ $t('去注册') }}</text></view>
  </view>
</template>

<script>
import { api } from '../../api/index.js';
import { store, setLogin } from '../../store/index.js';
import { friendlyErrorMessage } from '../../utils/errors.js';
import {
  GOOGLE_AUTH_CANCELLED,
  googleAuthErrorMessage,
  isAndroidGoogleAvailable,
  signInWithGoogleApp
} from '../../utils/googleAuth.js';

export default {
  data() { return { email: '', password: '', loading: false, googleLoading: false, googleAvailable: false, error: '' }; },
  onLoad() { this.googleAvailable = isAndroidGoogleAvailable(); },
  methods: {
    back() { uni.navigateBack(); },
    goRegister() { uni.redirectTo({ url: '/pages/register/register' }); },
    async submit() {
      if (this.loading || this.googleLoading) return;
      if (!this.email) { this.error = this.$t('请输入邮箱'); return; }
      if (!this.password) { this.error = this.$t('请输入密码'); return; }
      this.loading = true; this.error = '';
      try {
        const res = await api.auth.login({ email: this.email, password: this.password });
        setLogin(res);
        if (res.currentUser?.onboardingCompleted === false) uni.reLaunch({ url: '/pages/onboarding/onboarding' });
        else uni.reLaunch({ url: '/pages/discover/discover' });
      } catch (e) {
        this.error = friendlyErrorMessage(e, this.$t('登录没有成功，请稍后再试'));
      } finally { this.loading = false; }
    },
    async googleSubmit() {
      if (this.loading || this.googleLoading || !this.googleAvailable) return;
      this.googleLoading = true; this.error = '';
      try {
        const { idToken } = await signInWithGoogleApp();
        const res = await api.auth.googleLogin({ idToken });
        setLogin(res);
        if (res.currentUser?.onboardingCompleted === false) uni.reLaunch({ url: '/pages/onboarding/onboarding' });
        else uni.reLaunch({ url: '/pages/discover/discover' });
      } catch (e) {
        if (e?.errCode === GOOGLE_AUTH_CANCELLED) return;
        this.error = e?.errCode
          ? googleAuthErrorMessage(e, key => this.$t(key))
          : friendlyErrorMessage(e, this.$t('Google 登录没有成功，请稍后再试'));
      } finally { this.googleLoading = false; }
    }
  }
};
</script>

<style>
page { background-color: #f5f0e6; }
</style>

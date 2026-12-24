<template>
  <view class="auth-page">
    <view class="auth-head">
      <button class="back-btn" @tap="back">‹</button>
    </view>
    <text class="eyebrow">JOIN soulmdo</text>
    <view class="auth-title">{{ $t('从这里开始。') }}</view>
    <view class="auth-sub">{{ $t('用邮箱创建账号，从一个共同爱好开始认识彼此。') }}</view>

    <view class="field">
      <text class="field-label">{{ $t('邮箱') }}</text>
      <input class="input" v-model.trim="email" type="text" placeholder="your@email.com" />
    </view>
    <view class="field">
      <text class="field-label">{{ $t('邮箱验证码') }}</text>
      <view class="code-row">
        <input class="input" v-model.trim="code" type="number" maxlength="6" :placeholder="$t('6 位验证码')" />
        <button class="code-button" :disabled="sending || countdown > 0" @tap="sendCode">{{ countdown > 0 ? countdown + 's' : $t('获取验证码') }}</button>
      </view>
    </view>
    <view class="field">
      <text class="field-label">{{ $t('密码') }}</text>
      <input class="input" v-model="password" password :placeholder="$t('8–32 位，含字母与数字')" />
    </view>
    <view class="field">
      <text class="field-label">{{ $t('确认密码') }}</text>
      <input class="input" v-model="confirmPassword" password :placeholder="$t('再输入一次密码')" @confirm="submit" />
    </view>
    <view v-if="error" class="form-error">{{ error }}</view>
    <button class="btn btn-primary btn-block" :disabled="loading || googleLoading" @tap="submit">{{ loading ? $t('正在创建…') : $t('创建账号') }}</button>
    <!-- #ifdef APP-PLUS -->
    <view v-if="googleAvailable" class="google-auth-block">
      <view class="auth-divider"><text>{{ $t('或') }}</text></view>
      <button class="btn btn-block google-btn" :disabled="loading || googleLoading" @tap="googleSubmit">
        <text class="google-g">G</text>
        <text>{{ googleLoading ? $t('正在打开 Google…') : $t('使用 Google 继续') }}</text>
      </button>
    </view>
    <!-- #endif -->
    <view class="auth-foot">{{ $t('已有账号？') }}<text class="link" @tap="goLogin">{{ $t('去登录') }}</text></view>
  </view>
</template>

<script>
import { api } from '../../api/index.js';
import { setLogin } from '../../store/index.js';
import { friendlyErrorMessage } from '../../utils/errors.js';
import {
  GOOGLE_AUTH_CANCELLED,
  googleAuthErrorMessage,
  isAndroidGoogleAvailable,
  signInWithGoogleApp
} from '../../utils/googleAuth.js';

export default {
  data() {
    return { email: '', code: '', password: '', confirmPassword: '', loading: false, googleLoading: false, googleAvailable: false, sending: false, countdown: 0, timer: null, error: '' };
  },
  onLoad() { this.googleAvailable = isAndroidGoogleAvailable(); },
  onUnload() { if (this.timer) clearInterval(this.timer); },
  methods: {
    back() { uni.navigateBack(); },
    goLogin() { uni.redirectTo({ url: '/pages/login/login' }); },
    startCountdown(seconds) {
      if (this.timer) clearInterval(this.timer);
      this.countdown = Number(seconds || 60);
      this.timer = setInterval(() => {
        this.countdown -= 1;
        if (this.countdown <= 0) { clearInterval(this.timer); this.timer = null; this.countdown = 0; }
      }, 1000);
    },
    async sendCode() {
      if (this.sending || this.countdown > 0) return;
      if (!this.email) { this.error = this.$t('请先输入邮箱'); return; }
      this.error = ''; this.sending = true;
      try {
        const res = await api.auth.sendRegisterEmailCode({ email: this.email });
        this.startCountdown(res?.resendAfterSeconds || 60);
        uni.showToast({ title: this.$t('验证码已发送，请查收邮箱'), icon: 'none' });
      } catch (e) { this.error = friendlyErrorMessage(e, '验证码发送失败，请稍后再试'); }
      finally { this.sending = false; }
    },
    async submit() {
      if (this.loading || this.googleLoading) return;
      if (!this.email) { this.error = this.$t('请输入邮箱'); return; }
      if (!this.code) { this.error = this.$t('请输入邮箱验证码'); return; }
      if (!this.password) { this.error = this.$t('请输入密码'); return; }
      if (this.password !== this.confirmPassword) { this.error = this.$t('两次输入的密码不一致'); return; }
      this.loading = true; this.error = '';
      try {
        const res = await api.auth.register({ email: this.email, code: this.code, password: this.password, confirmPassword: this.confirmPassword });
        setLogin(res);
        if (res.currentUser?.onboardingCompleted === false) uni.reLaunch({ url: '/pages/onboarding/onboarding' });
        else uni.reLaunch({ url: '/pages/discover/discover' });
      } catch (e) { this.error = friendlyErrorMessage(e, '注册没有成功，请稍后再试'); }
      finally { this.loading = false; }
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

<template>
  <view class="launch-screen">
    <view class="launch-bg">
      <view class="launch-orb launch-orb-coral"></view>
      <view class="launch-orb launch-orb-sage"></view>
      <view class="launch-orbit launch-orbit-1"></view>
      <view class="launch-orbit launch-orbit-2"></view>
      <view class="launch-orbit launch-orbit-3"></view>
      <text class="launch-star launch-star-1">✦</text>
      <text class="launch-star launch-star-2">✦</text>
      <text class="launch-star launch-star-3">✦</text>
      <text class="launch-star launch-star-4">✦</text>
    </view>
    <view class="launch-content">
      <view class="launch-logo-ring">
        <image class="launch-logo" src="/static/soulmdo-logo.png" mode="aspectFit" />
      </view>
      <text class="launch-name">soulmdo</text>
      <text class="launch-tagline">{{ $t('听见同频，慢慢靠近') }}</text>
      <view class="launch-rule">
        <view class="launch-rule-line"></view>
        <text class="launch-rule-dot">◆</text>
        <view class="launch-rule-line"></view>
      </view>
      <text class="launch-domain">soulmdo.com</text>
      <view v-if="bootError" class="launch-error">
        <text>{{ bootError }}</text>
        <button class="btn btn-primary btn-sm launch-retry" @tap="retry">{{ $t('重试') }}</button>
      </view>
    </view>
    <text class="launch-footer">MEET YOUR FREQUENCY</text>
  </view>
</template>

<script>
import { store } from '../../store/index.js';
import { bootstrapSession } from '../../store/session.js';

export default {
  data() {
    return { bootError: '' };
  },
  onLoad() { this.enter(); },
  methods: {
    async enter() {
      const result = await bootstrapSession();
      if (store.bootError) { this.bootError = store.bootError; return; }
      if (store.token && store.user?.onboardingCompleted === false) uni.reLaunch({ url: '/pages/onboarding/onboarding' });
      else if (store.token) uni.reLaunch({ url: '/pages/discover/discover' });
      else uni.reLaunch({ url: '/pages/welcome/welcome' });
    },
    async retry() {
      this.bootError = ''; store.bootError = '';
      await this.enter();
    }
  }
};
</script>

<style>
.launch-screen { position: relative; width: 100%; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 120rpx 48rpx calc(150rpx + env(safe-area-inset-bottom)); overflow: hidden; text-align: center; background: linear-gradient(165deg, #fbf7ef 0%, #f5f0e6 46%, #eee3d1 100%); }
.launch-bg { position: absolute; top: 0; left: 0; right: 0; bottom: 0; overflow: hidden; pointer-events: none; }
.launch-orb { position: absolute; border-radius: 50%; }
.launch-orb-coral { width: 640rpx; height: 640rpx; right: -290rpx; top: -210rpx; background: radial-gradient(circle at 45% 50%, rgba(240,102,77,.31) 0%, rgba(240,102,77,0) 69%); }
.launch-orb-sage { width: 760rpx; height: 760rpx; left: -360rpx; bottom: -280rpx; background: radial-gradient(circle at 55% 45%, rgba(99,145,123,.24) 0%, rgba(99,145,123,0) 69%); }
.launch-orbit { position: absolute; left: 50%; top: 43%; border-radius: 50%; border: 2rpx solid rgba(23,61,53,.08); transform: translate(-50%, -50%); }
.launch-orbit-1 { width: 520rpx; height: 520rpx; border-top-color: rgba(240,102,77,.28); transform: translate(-50%, -50%) rotate(-18deg); }
.launch-orbit-2 { width: 740rpx; height: 740rpx; border-color: rgba(23,61,53,.06); }
.launch-orbit-3 { width: 980rpx; height: 980rpx; border-color: rgba(23,61,53,.045); }
.launch-star { position: absolute; line-height: 1; }
.launch-star-1 { left: 17%; top: 17%; font-size: 34rpx; color: rgba(240,102,77,.62); }
.launch-star-2 { right: 12%; top: 25%; font-size: 26rpx; color: rgba(23,61,53,.38); }
.launch-star-3 { left: 13%; top: 56%; font-size: 24rpx; color: rgba(240,102,77,.4); }
.launch-star-4 { right: 15%; top: 68%; font-size: 32rpx; color: rgba(240,102,77,.45); }
.launch-content { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; }
.launch-logo-ring { width: 258rpx; height: 258rpx; border-radius: 50%; padding: 12rpx; display: flex; align-items: center; justify-content: center; background: rgba(255,253,247,.78); box-shadow: 0 30rpx 80rpx rgba(79,64,108,.16), 0 0 0 16rpx rgba(255,253,247,.24); }
.launch-logo { width: 234rpx; height: 234rpx; border-radius: 50%; display: block; }
.launch-name { margin-top: 30rpx; font-family: Georgia, "Times New Roman", serif; font-size: 112rpx; line-height: 1; font-weight: 700; letter-spacing: -3rpx; color: #173d35; }
.launch-tagline { margin-top: 26rpx; font-size: 31rpx; letter-spacing: 6rpx; color: #5e786c; }
.launch-rule { display: flex; align-items: center; gap: 16rpx; margin-top: 22rpx; }
.launch-rule-line { width: 118rpx; height: 2rpx; background: rgba(23,61,53,.26); }
.launch-rule-dot { font-size: 17rpx; line-height: 1; color: #f0664d; }
.launch-domain { margin-top: 18rpx; font-size: 22rpx; letter-spacing: 4rpx; color: #7c9087; }
.launch-footer { position: absolute; left: 0; right: 0; bottom: calc(64rpx + env(safe-area-inset-bottom)); z-index: 2; font-size: 23rpx; letter-spacing: 8rpx; color: #7c9087; }
.launch-error { display: flex; flex-direction: column; align-items: center; gap: 24rpx; margin-top: 40rpx; color: #6e8079; font-size: 24rpx; }
.launch-retry { min-height: 62rpx; padding: 8rpx 40rpx; }
</style>

<template>
  <view class="welcome-screen">
    <view class="welcome-top">
      <view class="brand">
        <view class="brand-mark" style="background:rgba(255,253,247,.18); border:1px solid rgba(255,255,255,.3)">◉</view>
        <text class="brand-name" style="color:#fffdf7">soulmdo.com</text>
      </view>
      <text class="welcome-pill">{{ $t('GLOBAL · 200+ 国家和地区') }}</text>
    </view>
    <view class="welcome-copy">
      <text class="eyebrow" style="color:#ff9d88">VOICE-FIRST SOCIAL · GLOBAL · 2026</text>
      <view class="display">{{ $t('听见同频，') }}<br><text class="accent">{{ $t('慢慢靠近。') }}</text></view>
      <view class="sub">{{ $t('从一个共同爱好开始，') }}<br>{{ $t('用文字和声音，认识世界各地同频的人。') }}</view>
    </view>
    <view class="welcome-sheet">
      <text class="eyebrow">WELCOME TO soulmdo.com</text>
      <view class="title">{{ $t('先认识，再靠近。') }}</view>
      <view class="small muted">{{ $t('从一个共同爱好开始，慢慢遇见同频的人。') }}</view>
      <view class="welcome-actions">
        <button class="btn btn-primary btn-block" @tap="goRegister">{{ $t('用邮箱创建账号 →') }}</button>
        <button class="btn btn-ghost btn-block" @tap="goLogin">{{ $t('已有账号 · 登录') }}</button>
      </view>
      <view class="tiny muted center" style="margin-top:22rpx">{{ $t('只用邮箱注册，不收集手机号与实名信息') }}</view>
    </view>
  </view>
</template>

<script>
export default {
  methods: {
    goLogin() { uni.navigateTo({ url: '/pages/login/login' }); },
    goRegister() { uni.navigateTo({ url: '/pages/register/register' }); }
  }
};
</script>

<style>
page { background-color: #f5f0e6; }
</style>

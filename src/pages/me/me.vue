<template>
  <view class="screen">
    <view class="topbar">
      <view class="brand">
        <view class="brand-mark">◉</view>
        <text class="brand-name">soulmdo.com</text>
      </view>
    </view>
    <view class="page">
      <view v-if="error" class="form-error">{{ error }} <text class="link" @tap="load">重试</text></view>
      <view v-if="loading && !profile" class="loading">{{ $t('正在打开你的主页…') }}</view>
      <template v-else-if="profile">
        <view class="profile-hero">
          <view class="row" style="gap:26rpx">
            <image v-if="profile.avatarUrl" class="avatar" :src="profile.avatarUrl" mode="aspectFill" />
            <view v-else class="avatar avatar-text" style="background:rgba(255,253,247,.22);color:#fffdf7;font-size:48rpx">{{ firstChar(profile.nickname) }}</view>
            <view class="grow">
              <view class="profile-name">{{ profile.nickname || 'soulmdo 的新朋友' }}</view>
              <view class="profile-meta">{{ profile.emailMasked }}<text v-if="profile.age"> · {{ profile.age }} 岁</text></view>
              <view class="profile-meta">{{ [profile.cityName, profile.countryName].filter(Boolean).join(' · ') || '还未填写地区' }}</view>
            </view>
          </view>
          <view class="profile-meta" style="margin-top:22rpx">已加入 {{ joinedDays }} 天</view>
        </view>

        <view class="stats">
          <view class="stat"><text class="num">{{ profile.momentCount || 0 }}</text><text class="label">{{ $t('动态') }}</text></view>
          <view class="stat"><text class="num">{{ profile.receivedLikeCount || 0 }}</text><text class="label">{{ $t('获赞') }}</text></view>
          <view class="stat"><text class="num">{{ profile.totalViewCount || 0 }}</text><text class="label">{{ $t('被浏览') }}</text></view>
        </view>

        <view class="card">
          <text class="eyebrow">ABOUT ME</text>
          <view style="font-size:29rpx;line-height:1.8;margin-top:12rpx">{{ profile.signature || '还没有写下自己的同频签名。' }}</view>
          <view v-if="profile.bio" class="small muted" style="margin-top:12rpx;line-height:1.8">{{ profile.bio }}</view>
          <view v-if="(profile.interestTags || []).length" class="tags" style="margin-top:20rpx">
            <text v-for="tag in profile.interestTags" :key="tag.tagId || tag.code" class="tag">{{ tag.displayName }}</text>
          </view>
        </view>

        <view class="menu-row" @tap="goMoments"><text>{{ $t('我的动态') }}</text><text class="arrow">›</text></view>
        <view class="menu-row" @tap="goSecurity"><text>{{ $t('账号安全') }}</text><text class="arrow">›</text></view>
        <view class="menu-row" @tap="goBlocklist"><text>{{ $t('黑名单') }}</text><text class="arrow">›</text></view>
        <view class="menu-row" @tap="chooseLanguage"><text>{{ $t('语言') }}</text><text class="small muted">{{ currentLanguageLabel }} ›</text></view>
        <button class="btn btn-ghost btn-block" style="margin-top:30rpx" @tap="logout">{{ $t('退出登录') }}</button>
        <view class="about-card">{{ $t('soulmdo.com — 听见同频，慢慢靠近。') }}<br>{{ $t('语音通话不录音、不保存、不生成通话记录。') }}</view>
      </template>
      <view class="safe-bottom"></view>
    </view>
  </view>
</template>

<script>
import { api } from '../../api/index.js';
import { store, clearSession } from '../../store/index.js';
import { friendlyErrorMessage } from '../../utils/errors.js';
import { LANGUAGE_OPTIONS, languageLabel, currentLocale, applyLocale, deviceTimeZone } from '../../i18n/index.js';

export default {
  data() { return { profile: null, loading: true, error: '' }; },
  computed: {
    currentLanguageLabel() { return languageLabel(currentLocale()); },
    joinedDays() {
      const t = new Date(this.profile?.joinedAt || 0).getTime();
      if (!Number.isFinite(t) || !t) return 1;
      return Math.max(1, Math.floor((Date.now() - t) / 86400000) + 1);
    }
  },
  onShow() {
    if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
    this.load();
  },
  async onPullDownRefresh() { await this.load(); uni.stopPullDownRefresh(); },
  methods: {
    firstChar(name) { return String(name || '我').slice(0, 1); },
    goMoments() { uni.switchTab({ url: '/pages/moments/moments' }); },
    goSecurity() { uni.navigateTo({ url: '/pages/account-security/account-security' }); },
    goBlocklist() { uni.navigateTo({ url: '/pages/blocklist/blocklist' }); },
    chooseLanguage() {
      uni.showActionSheet({
        itemList: LANGUAGE_OPTIONS.map(option => option.label),
        success: result => { this.changeLanguage(LANGUAGE_OPTIONS[result.tapIndex]?.value); }
      });
    },
    async changeLanguage(value) {
      if (!value) return;
      const option = LANGUAGE_OPTIONS.find(item => item.value === value);
      applyLocale(value);
      try {
        await api.locale.updateLocaleSetting({
          languageTag: value,
          timezone: deviceTimeZone(),
          formatLocale: option?.formatLocale || 'en-US'
        });
        await this.load();
      } catch (_) { /* 本地语言已切换，服务端同步失败不阻断使用 */ }
    },
    async load() {
      this.error = '';
      if (!this.profile) this.loading = true;
      try { this.profile = await api.profile.getMyProfile(); }
      catch (e) {
        if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
        this.error = friendlyErrorMessage(e, '暂时打不开你的主页');
      } finally { this.loading = false; }
    },
    async logout() {
      try { await api.auth.logout({}); } catch (_) {}
      clearSession();
      uni.reLaunch({ url: '/pages/welcome/welcome' });
    }
  }
};
</script>

<style>
page { background-color: #f5f0e6; }
</style>

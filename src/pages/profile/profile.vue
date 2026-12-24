<template>
  <view class="screen">
    <view class="topbar">
      <button class="back-btn" @tap="back">‹</button>
      <text class="top-title">个人主页</text>
      <view style="width:68rpx"></view>
    </view>
    <view class="page">
      <view v-if="error" class="form-error">{{ error }} <text class="link" @tap="load">重试</text></view>
      <view v-if="loading" class="loading">正在认识 TA…</view>
      <template v-else-if="profile">
        <view class="profile-hero">
          <view class="row" style="gap:26rpx">
            <image v-if="profile.avatarUrl" class="avatar" :src="profile.avatarUrl" mode="aspectFill" />
            <view v-else class="avatar avatar-text" style="background:rgba(255,253,247,.22);color:#fffdf7;font-size:48rpx">{{ firstChar(profile.nickname) }}</view>
            <view class="grow">
              <view class="profile-name">{{ profile.nickname || '同频的人' }}</view>
              <view class="profile-meta">
                <text v-if="profile.age">{{ profile.age }} 岁 · </text>{{ [profile.cityName, profile.countryName].filter(Boolean).join(' · ') || '世界某处' }}
              </view>
            </view>
          </view>
          <view style="margin-top:28rpx;color:rgba(255,253,247,.9);font-size:27rpx;line-height:1.8;position:relative;z-index:1">{{ profile.signature || profile.bio || '还没有写下自己的同频签名。' }}</view>
        </view>
        <view v-if="profile.bio && profile.signature" class="card">
          <text class="eyebrow">ABOUT ME</text>
          <view style="margin-top:10rpx;line-height:1.85">{{ profile.bio }}</view>
        </view>
        <view class="section-title" style="margin-top:34rpx">TA 的兴趣</view>
        <view v-if="(profile.interestTags || []).length" class="tags" style="margin-top:16rpx">
          <text v-for="tag in profile.interestTags" :key="tag.tagId || tag.code" class="tag">{{ tag.displayName }}</text>
        </view>
        <view v-else class="small muted" style="margin-top:12rpx">还没有公开兴趣。</view>
        <view class="notice" v-if="profile.commonInterestCount">你们有 {{ profile.commonInterestCount }} 个共同兴趣。</view>
        <button class="btn btn-primary btn-block" style="margin-top:26rpx" @tap="openChat">发消息</button>
        <view class="row" style="margin-top:16rpx">
          <button class="btn btn-ghost btn-sm grow" @tap="goReport">举报</button>
          <button class="btn btn-ghost btn-sm grow" :disabled="blocking" @tap="blockUser">{{ blocking ? '处理中…' : '拉黑' }}</button>
        </view>
      </template>
      <view class="safe-bottom"></view>
    </view>
  </view>
</template>

<script>
import { api } from '../../api/index.js';
import { store } from '../../store/index.js';
import { friendlyErrorMessage } from '../../utils/errors.js';

export default {
  data() { return { id: '', profile: null, loading: true, error: '', blocking: false }; },
  onLoad(options) { this.id = String(options?.id || ''); this.load(); },
  methods: {
    back() { uni.navigateBack(); },
    firstChar(name) { return String(name || '人').slice(0, 1); },
    openChat() {
      uni.navigateTo({ url: '/pages/chat/chat?id=' + encodeURIComponent(this.id) + '&name=' + encodeURIComponent(this.profile?.nickname || '') });
    },
    goReport() { uni.navigateTo({ url: '/pages/report/report?type=USER&id=' + encodeURIComponent(this.id) }); },
    blockUser() {
      if (this.blocking) return;
      uni.showModal({
        title: '拉黑对方',
        content: '拉黑后对方不会出现在你的推荐里，也不能再给你发私信。',
        success: result => { if (result.confirm) this.confirmBlock(); }
      });
    },
    async confirmBlock() {
      this.blocking = true;
      try {
        await api.blocks.blockUser({ userId: this.id });
        uni.showToast({ title: '已拉黑', icon: 'none' });
        setTimeout(() => uni.navigateBack(), 400);
      } catch (e) { uni.showToast({ title: friendlyErrorMessage(e, '操作没有成功，请稍后再试'), icon: 'none' }); }
      finally { this.blocking = false; }
    },
    async load() {
      if (!this.id) { this.loading = false; this.error = '没有找到这个人'; return; }
      this.loading = true; this.error = '';
      try { this.profile = await api.users.getUserProfile(this.id); }
      catch (e) {
        if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
        this.error = friendlyErrorMessage(e, '暂时看不到 TA 的主页');
      } finally { this.loading = false; }
    }
  }
};
</script>

<style>
page { background-color: #f5f0e6; }
</style>

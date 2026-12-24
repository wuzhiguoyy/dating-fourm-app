<template>
  <view class="screen">
    <view class="topbar">
      <button class="back-btn" @tap="back">‹</button>
      <text class="top-title">黑名单</text>
      <view style="width:68rpx"></view>
    </view>
    <view class="page">
      <view v-if="error" class="form-error">{{ error }} <text class="link" @tap="load">重试</text></view>
      <view v-if="loading" class="loading">正在查看黑名单…</view>
      <view v-else-if="!items.length" class="empty"><text class="empty-title">黑名单是空的</text>被拉黑的人不会出现在你的推荐里。</view>
      <view v-for="item in items" :key="item.userId" class="person-card">
        <image v-if="item.avatarUrl" class="avatar" :src="item.avatarUrl" mode="aspectFill" />
        <view v-else class="avatar avatar-text">{{ firstChar(item.nickname) }}</view>
        <view class="grow"><view class="moment-name">{{ item.nickname || '同频的人' }}</view><view class="tiny muted">{{ timeAgo(item.blockedAt) }}拉黑</view></view>
        <button class="btn btn-ghost btn-sm" :disabled="busyId === item.userId" @tap="unblock(item)">{{ busyId === item.userId ? '…' : '解除' }}</button>
      </view>
      <view class="safe-bottom"></view>
    </view>
  </view>
</template>

<script>
import { api } from '../../api/index.js';
import { store } from '../../store/index.js';
import { friendlyErrorMessage } from '../../utils/errors.js';
import { timeAgo } from '../../utils/format.js';

export default {
  data() { return { items: [], loading: true, error: '', busyId: '' }; },
  onShow() { if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; } this.load(); },
  methods: {
    timeAgo,
    back() { uni.navigateBack(); },
    firstChar(name) { return String(name || '人').slice(0, 1); },
    async load() {
      this.loading = true; this.error = '';
      try { const page = await api.blocks.listBlocks({ pageNo: 1, pageSize: 50 }); this.items = page.items || []; }
      catch (e) { this.error = friendlyErrorMessage(e, '黑名单加载没有成功，请稍后再试'); }
      finally { this.loading = false; }
    },
    async unblock(item) {
      if (this.busyId) return;
      this.busyId = item.userId;
      try { await api.blocks.unblockUser(item.userId); this.items = this.items.filter(row => row.userId !== item.userId); uni.showToast({ title: '已解除拉黑', icon: 'none' }); }
      catch (e) { uni.showToast({ title: friendlyErrorMessage(e, '操作没有成功，请稍后再试'), icon: 'none' }); }
      finally { this.busyId = ''; }
    }
  }
};
</script>

<style>
page { background-color: #f5f0e6; }
</style>

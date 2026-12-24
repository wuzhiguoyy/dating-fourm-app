<template>
  <view class="screen">
    <view class="topbar">
      <button class="back-btn" @tap="back">‹</button>
      <text class="top-title">通知</text>
      <button class="link" :disabled="!unreadCount" @tap="markAll">全部已读</button>
    </view>
    <view class="page">
      <view v-if="error" class="form-error">{{ error }} <text class="link" @tap="load">重试</text></view>
      <view v-if="loading && !items.length" class="loading">正在查看通知…</view>
      <view v-else-if="!items.length" class="empty"><text class="empty-title">暂时没有新消息</text>有新的点赞、评论或私信时会出现在这里。</view>
      <view v-for="item in items" :key="item.notificationId" class="notification-item" :class="{ unread: !item.read }" @tap="open(item)">
        <image v-if="item.actor?.avatarUrl" class="avatar" :src="item.actor.avatarUrl" mode="aspectFill" />
        <view v-else class="avatar avatar-text">{{ item.type === 'SYSTEM' ? '系' : firstChar(item.actor?.nickname) }}</view>
        <view class="grow">
          <view class="notification-title"><text v-if="!item.read" class="unread-dot"></text>{{ item.title || typeTitle(item.type) }}</view>
          <view v-if="item.body" class="tiny muted">{{ item.body }}</view>
          <view class="tiny muted" style="margin-top:5rpx">{{ timeAgo(item.lastTriggeredAt) }}<text v-if="item.eventCount > 1"> · {{ item.eventCount }} 条</text></view>
        </view>
        <text class="muted" style="font-size:32rpx">›</text>
      </view>
      <view v-if="hasMore && items.length" class="center" style="margin-top:22rpx"><button class="btn btn-ghost btn-sm" :disabled="loadingMore" @tap="loadMore">{{ loadingMore ? '加载中…' : '加载更多' }}</button></view>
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
  data() { return { items: [], pageNo: 1, hasMore: false, loading: true, loadingMore: false, error: '' }; },
  computed: { unreadCount() { return this.items.filter(item => !item.read).length; } },
  onShow() { if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; } this.load(); },
  methods: {
    timeAgo,
    back() { uni.navigateBack(); },
    firstChar(name) { return String(name || '通').slice(0, 1); },
    typeTitle(type) { return { LIKE: '有人赞了你的动态', COMMENT: '有人评论了你的动态', DIRECT_MESSAGE: '有新的私信', SYSTEM: '系统通知' }[type] || '新通知'; },
    async load() {
      this.loading = true; this.error = '';
      try {
        const page = await api.notifications.listNotifications({ pageNo: 1, pageSize: 50 });
        this.items = page.items || []; this.pageNo = 1; this.hasMore = Boolean(page.hasMore);
        this.syncUnread();
      } catch (e) { this.error = friendlyErrorMessage(e, '通知加载没有成功，请稍后再试'); }
      finally { this.loading = false; }
    },
    async loadMore() {
      if (this.loadingMore || !this.hasMore) return;
      this.loadingMore = true;
      try {
        const page = await api.notifications.listNotifications({ pageNo: this.pageNo + 1, pageSize: 50 });
        this.items = this.items.concat(page.items || []); this.pageNo += 1; this.hasMore = Boolean(page.hasMore);
        this.syncUnread();
      } catch (e) { this.error = friendlyErrorMessage(e, '通知加载没有成功，请稍后再试'); }
      finally { this.loadingMore = false; }
    },
    syncUnread() { store.unread = this.items.filter(item => !item.read).length; },
    async markAll() {
      if (!this.unreadCount) return;
      try {
        await api.notifications.markAllRead();
        this.items = this.items.map(item => ({ ...item, read: true }));
        store.unread = 0;
      } catch (e) { uni.showToast({ title: friendlyErrorMessage(e, '操作没有成功，请稍后再试'), icon: 'none' }); }
    },
    async open(item) {
      if (!item.read) {
        try {
          await api.notifications.markNotificationRead(item.notificationId);
          item.read = true; this.syncUnread();
        } catch (_) {}
      }
      if (item.targetType === 'USER' && item.targetId) uni.navigateTo({ url: '/pages/chat/chat?id=' + encodeURIComponent(item.targetId) });
      else if (item.targetType === 'MOMENT' && item.targetId) uni.navigateTo({ url: '/pages/moment-detail/moment-detail?id=' + encodeURIComponent(item.targetId) });
      else if (item.targetType === 'SANCTION' || item.targetType === 'ACCOUNT') uni.navigateTo({ url: '/pages/account-security/account-security' });
      else if (item.targetType === 'UNAVAILABLE') uni.showToast({ title: '这条内容已经不在了', icon: 'none' });
    }
  }
};
</script>

<style>
.notification-item { display: flex; align-items: center; gap: 18rpx; padding: 24rpx 4rpx; border-bottom: 1px solid rgba(23,61,53,.1); }
.notification-item.unread { background: rgba(255,253,247,.5); }
.notification-title { font-size: 28rpx; font-weight: 600; line-height: 1.5; }
</style>

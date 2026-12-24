<template>
  <view class="screen">
    <view class="topbar">
      <view class="brand">
        <view class="brand-mark">◉</view>
        <text class="brand-name">soulmdo.com</text>
      </view>
    </view>
    <view class="page">
      <text class="eyebrow">MESSAGES · 私信</text>
      <view class="display" style="font-size:60rpx">{{ $t('和同频的人，') }}<br>{{ $t('慢慢聊。') }}</view>
      <view v-if="items.length">
        <view v-for="item in items" :key="item.peerId" class="conv-row" @tap="openChat(item)">
          <image v-if="item.avatarUrl" class="messages-avatar" :src="item.avatarUrl" mode="aspectFill" />
          <view v-else class="messages-avatar avatar-text">{{ firstChar(item.peerName) }}</view>
          <view class="grow">
            <view class="conv-name">{{ item.peerName || '同频的人' }}</view>
            <view class="conv-preview">{{ item.preview || '还没有消息' }}</view>
          </view>
          <view v-if="item.unread" class="unread-dot">{{ item.unread > 99 ? '99+' : item.unread }}</view>
          <text class="tiny muted">{{ timeAgo(item.createdAt) }}</text>
        </view>
      </view>
      <view v-else class="empty" style="margin-top:36rpx">
        <text class="empty-title">还没有对话</text>
        {{ $t('去发现页遇见一个同频的人，从这里开始慢慢聊。') }}
      </view>
      <view class="notice">{{ $t('聊天记录只保存在这台设备；对方上线后会收到消息。') }}</view>
      <button class="btn btn-primary btn-block" @tap="goDiscover">{{ $t('去发现同频的人') }}</button>
      <view class="safe-bottom"></view>
    </view>
  </view>
</template>

<script>
import { store } from '../../store/index.js';
import { localChat } from '../../store/chat.js';
import { signal } from '../../realtime/signal.js';
import { timeAgo } from '../../utils/format.js';

export default {
  data() { return { items: [], offChat: null }; },
  onLoad() {
    this.offChat = signal.on('chat', () => this.load());
  },
  onUnload() { if (this.offChat) this.offChat(); },
  onShow() {
    if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
    this.load();
  },
  methods: {
    timeAgo,
    firstChar(name) { return String(name || '聊').slice(0, 1); },
    load() {
      this.items = localChat.listConversations().map(item => ({ ...item, avatarUrl: item.peerAvatar || '' }));
      const total = this.items.reduce((sum, item) => sum + (item.unread || 0), 0);
      if (total > 0) uni.setTabBarBadge({ index: 2, text: total > 99 ? '99+' : String(total) });
      else uni.removeTabBarBadge({ index: 2 });
    },
    openChat(item) {
      uni.navigateTo({ url: '/pages/chat/chat?id=' + encodeURIComponent(item.peerId) + '&name=' + encodeURIComponent(item.peerName || '') });
    },
    goDiscover() { uni.switchTab({ url: '/pages/discover/discover' }); }
  }
};
</script>

<style>
.unread-dot { min-width: 34rpx; height: 34rpx; padding: 0 8rpx; border-radius: 999rpx; background: #f0664d; color: #fffdf8; font-size: 20rpx; display: flex; align-items: center; justify-content: center; }
</style>

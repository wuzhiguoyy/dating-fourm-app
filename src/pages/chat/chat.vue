<template>
  <view class="screen chat-screen">
    <view class="topbar">
      <button class="back-btn" @tap="back">‹</button>
      <view class="row grow" style="justify-content:center">
        <image v-if="peer?.avatarUrl" class="avatar" style="width:62rpx;height:62rpx" :src="peer.avatarUrl" mode="aspectFill" />
        <view v-else class="avatar avatar-text" style="width:62rpx;height:62rpx;font-size:24rpx">{{ firstChar(peer?.nickname) }}</view>
        <view>
          <view class="top-title" style="font-size:30rpx">{{ peer?.nickname || '同频的人' }}</view>
          <view class="tiny muted">{{ connected ? $t('在线') : $t('正在连接…') }}</view>
        </view>
      </view>
      <!-- #ifndef MP-WEIXIN -->
      <button class="icon-circle" @tap="startVoiceCall">☎</button>
      <!-- #endif -->
      <!-- #ifdef MP-WEIXIN -->
      <view style="width:68rpx"></view>
      <!-- #endif -->
    </view>

    <scroll-view scroll-y class="chat-body" :scroll-into-view="scrollIntoView">
      <view v-if="historyHasMore" style="padding:6rpx 0">
        <button class="btn btn-ghost btn-sm" :disabled="historyLoading" @tap="loadOlderHistory">{{ historyLoading ? $t('加载中…') : $t('加载更早消息') }}</button>
      </view>
      <view v-if="!messages.length" class="empty" style="margin-top:40rpx">
        <text class="empty-title">{{ $t('打个招呼吧') }}</text>
        {{ $t('从一个共同兴趣开始，慢慢认识彼此。') }}
      </view>
      <view v-for="m in messages" :key="m.id" class="bubble-row" :class="m.direction">
        <view class="bubble" :class="[m.direction, { recalled: m.recalled }]">
          <view v-if="m.recalled" class="bubble-recall">{{ m.direction === 'out' ? $t('你撤回了一条消息') : $t('对方撤回了一条消息') }}</view>
          <template v-else>
            <view v-if="m.images && m.images.length" class="bubble-images">
              <image v-for="(image, index) in m.images" :key="image.mediaId || index" class="bubble-image" :src="image.src || image.url" mode="aspectFill" @tap="previewImage(m, index)" />
            </view>
            <text v-if="m.text" class="bubble-text" selectable>{{ m.text }}</text>
            <view class="bubble-meta">
              <text>{{ messageTime(m.createdAt) }}</text>
              <template v-if="m.direction === 'out'">
                <text v-if="m.status"> · {{ statusLabel(m) }}</text>
                <text v-if="m.status === 'failed'" class="bubble-action" @tap="retry(m)">{{ $t('重试') }}</text>
                <text v-if="canRecall(m)" class="bubble-action" @tap="recall(m)">{{ $t('撤回') }}</text>
              </template>
            </view>
          </template>
        </view>
      </view>
      <view id="chat-bottom" style="height:24rpx"></view>
    </scroll-view>

    <view class="composer">
      <button class="plus-btn" :disabled="uploadingImage" @tap="chooseImage">{{ uploadingImage ? '…' : '＋' }}</button>
      <input class="input composer-input" v-model="text" maxlength="1000" :placeholder="$t('写消息……')" confirm-type="send" @confirm="send" />
      <button class="send-btn" :disabled="!text.trim()" @tap="send">↑</button>
    </view>
  </view>
</template>

<script>
import { api } from '../../api/index.js';
import { store } from '../../store/index.js';
import { localChat } from '../../store/chat.js';
import { signal, signalState } from '../../realtime/signal.js';
import { friendlyErrorMessage } from '../../utils/errors.js';
import { uploadImage } from '../../api/upload.js';

export default {
  data() {
    return {
      id: '', peer: null, messages: [], text: '', now: Date.now(), timer: null, offChat: null,
      connected: false, uploadingImage: false, historyCursor: '', historyHasMore: false, historyLoading: false,
      scrollIntoView: ''
    };
  },
  onLoad(options) {
    if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
    this.id = String(options?.id || '');
    this.peer = { nickname: options?.name ? decodeURIComponent(options.name) : '同频的人', avatarUrl: '' };
    this.connected = signalState.connected;
    this.offChat = signal.on('chat', () => this.refresh());
    this.timer = setInterval(() => { this.now = Date.now(); this.connected = signalState.connected; }, 1000);
    signal.connect();
    this.refresh();
    this.syncServerHistory();
    this.loadPeer();
  },
  onUnload() {
    if (this.offChat) this.offChat();
    if (this.timer) clearInterval(this.timer);
  },
  methods: {
    firstChar(name) { return String(name || '人').slice(0, 1); },
    back() { uni.navigateBack(); },
    async syncServerHistory() {
      if (!this.id) return;
      try {
        const page = await api.chat.listMessages({ peerId: this.id, limit: 50 });
        const items = Array.isArray(page?.items) ? page.items : [];
        this.historyCursor = items.length ? String(items[0].messageId || '') : '';
        this.historyHasMore = Boolean(page?.hasMore);
        if (items.length) {
          localChat.mergeServerMessages(this.id, this.peer, items);
          this.refresh();
        }
      } catch (e) {
        console.warn('[chat-history] sync failed', e);
      }
    },
    async loadOlderHistory() {
      if (this.historyLoading || !this.historyHasMore || !this.historyCursor) return;
      this.historyLoading = true;
      try {
        const page = await api.chat.listMessages({ peerId: this.id, limit: 50, beforeId: this.historyCursor });
        const items = Array.isArray(page?.items) ? page.items : [];
        if (items.length) {
          localChat.mergeServerMessages(this.id, this.peer, items);
          this.messages = localChat.listMessages(this.id);
        }
        this.historyHasMore = Boolean(page?.hasMore);
        if (items.length) this.historyCursor = String(items[0].messageId || this.historyCursor);
        else this.historyHasMore = false;
      } catch (e) {
        console.warn('[chat-history] load older failed', e);
      } finally {
        this.historyLoading = false;
      }
    },
    statusLabel(message) {
      const key = { sending: '发送中…', sent: '已发送', delivered: '已送达', read: '已读', failed: '发送失败' }[message.status];
      return key ? this.$t(key) : '';
    },
    messageTime(value) {
      const date = new Date(value);
      if (!Number.isFinite(date.getTime())) return '';
      return String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
    },
    canRecall(message) {
      return message.direction === 'out' && !message.recalled
        && ['sent', 'delivered', 'read'].includes(message.status)
        && this.now - new Date(message.createdAt).getTime() < 120000;
    },
    async loadPeer() {
      if (!this.id) return;
      try { const profile = await api.users.getUserProfile(this.id); this.peer = profile; this.connected = signalState.connected; }
      catch (_) {}
    },
    refresh() {
      this.messages = localChat.listMessages(this.id);
      const incoming = this.messages.filter(m => m.direction === 'in' && !m.read && !m.recalled).map(m => m.clientMessageId).slice(0, 50);
      if (incoming.length) {
        localChat.markPeerRead(this.id);
        if (signalState.connected) signal.sendFrame({ type: 'CHAT_READ', to: this.id, data: { clientMessageIds: incoming } }, true);
        this.messages = localChat.listMessages(this.id);
      }
      this.scrollToBottom();
    },
    scrollToBottom() {
      this.scrollIntoView = '';
      this.$nextTick(() => { this.scrollIntoView = 'chat-bottom'; });
    },
    send() {
      const text = this.text.trim();
      if (!text) return;
      const ok = signal.sendChat(this.id, this.peer, text);
      if (ok) this.text = '';
      this.refresh();
    },
    retry(message) {
      if (this.messages.some(m => m.status === 'sending')) return;
      signal.sendChat(this.id, this.peer, message.text, message.images || [], message.clientMessageId || message.id);
      this.refresh();
    },
    recall(message) {
      if (!this.canRecall(message)) return;
      signal.sendFrame({ type: 'CHAT_RECALL', to: this.id, data: { clientMessageId: message.clientMessageId || message.id } });
    },
    startVoiceCall() {
      if (!this.id) return;
      uni.navigateTo({ url: '/pages/call/call?outgoing=1&id=' + encodeURIComponent(this.id) + '&name=' + encodeURIComponent(this.peer?.nickname || '') });
    },
    previewImage(message, index) {
      const urls = (message.images || []).map(image => image.src || image.url).filter(Boolean);
      if (urls.length) uni.previewImage({ urls, current: urls[index] || urls[0] });
    },
    async chooseImage() {
      if (this.uploadingImage) return;
      try {
        const picked = await new Promise((resolve, reject) => uni.chooseImage({
          count: 1, sizeType: ['compressed'], sourceType: ['album', 'camera'], success: resolve, fail: reject
        }));
        const file = picked.tempFiles?.[0] || {};
        const path = picked.tempFilePaths?.[0] || file.path;
        if (!path) return;
        this.uploadingImage = true;
        const media = await uploadImage({ path, name: file.name, type: file.type, size: file.size, file: file.file || file.rawFile }, 'CHAT_IMAGE');
        const ok = signal.sendChat(this.id, this.peer, this.text.trim(), [media]);
        if (ok) this.text = '';
        this.refresh();
      } catch (e) {
        if (String(e?.errMsg || '').includes('cancel')) return;
        uni.showToast({ title: friendlyErrorMessage(e, '图片上传没有成功，请重试'), icon: 'none' });
      } finally { this.uploadingImage = false; }
    }
  }
};
</script>

<style>
.chat-screen { display: flex; flex-direction: column; height: 100vh; padding-bottom: 0; }
.chat-screen .topbar { flex: none; }
.chat-body { flex: 1; min-height: 0; padding: 10rpx 30rpx 160rpx; }
.bubble-row { display: flex; margin-bottom: 20rpx; }
.bubble-row.out { justify-content: flex-end; }
.bubble-row.in { justify-content: flex-start; }
.bubble { max-width: 78%; border-radius: 30rpx; padding: 20rpx 24rpx; background: #fffdf7; border: 1px solid rgba(23,61,53,.1); }
.bubble.out { background: #e1efe9; border-color: rgba(23,61,53,.08); }
.bubble.recalled { background: rgba(191,217,208,.28); color: #6e8079; }
.bubble-text { display: block; font-size: 29rpx; line-height: 1.7; white-space: pre-wrap; word-break: break-word; }
.bubble-images { display: flex; flex-wrap: wrap; gap: 8rpx; margin-bottom: 8rpx; }
.bubble-image { width: 270rpx; height: 270rpx; border-radius: 20rpx; background: #bfd9c8; }
.bubble-meta { display: flex; justify-content: flex-end; gap: 10rpx; flex-wrap: wrap; color: #81938c; font-size: 20rpx; margin-top: 8rpx; }
.bubble-action { color: #d45742; font-weight: 600; }
.bubble-recall { font-size: 24rpx; color: #6e8079; }
.bubble.out .bubble-recall { color: #547269; }
.composer { position: fixed; left: 0; right: 0; bottom: 0; z-index: 20; width: 100%; max-width: 1040rpx; margin: 0 auto; display: flex; align-items: center; gap: 14rpx; padding: 14rpx 28rpx calc(16rpx + env(safe-area-inset-bottom)); background: rgba(245,240,230,.95); border-top: 1px solid rgba(23,61,53,.1); }
.composer-input { flex: 1; height: 82rpx; border-radius: 999rpx; padding: 0 30rpx; }
.send-btn { width: 82rpx; height: 82rpx; border-radius: 50%; flex: none; background: #f0664d; color: #fffdf8; font-size: 38rpx; display: flex; align-items: center; justify-content: center; }
.send-btn[disabled] { opacity: .45; }
.plus-btn { width: 72rpx; height: 72rpx; border-radius: 50%; flex: none; border: 1px solid rgba(23,61,53,.14); background: #fffdf7; color: #17352f; font-size: 38rpx; display: flex; align-items: center; justify-content: center; }
.plus-btn[disabled] { opacity: .45; }
</style>

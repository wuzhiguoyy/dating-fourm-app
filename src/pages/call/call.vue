<template>
  <view class="call-screen" @tap="onCallTap">
    <view class="call-top">
      <button class="call-back" @tap="back">‹</button>
      <text class="call-eyebrow">VOICE CALL</text>
      <view style="width:68rpx"></view>
    </view>

    <view v-if="starting || status === 'calling' || status === 'connecting' || status === 'active'" class="call-main">
      <image v-if="peer?.avatarUrl" class="call-avatar" :src="peer.avatarUrl" mode="aspectFill" />
      <view v-else class="call-avatar avatar-text">{{ firstChar(name || peer?.nickname) }}</view>
      <view class="call-name">{{ peer?.nickname || name || callState.peerName || '同频的人' }}</view>
      <view class="call-status">{{ statusText }}</view>
      <view v-if="status === 'active'" class="call-clock">{{ clock }}</view>
      <view v-if="callState.remoteMuted" class="call-muted">对方已静音麦克风</view>
      <button v-if="status === 'active' && callState.audioBlocked" class="btn btn-primary btn-sm" style="margin-top:16rpx" @tap="enableSound">{{ $t('点击开启声音') }}</button>
      <view v-if="status === 'connecting' || status === 'active'" class="call-actions">
        <button class="call-round" :class="{ muted: callState.muted }" @tap="toggleMute">{{ callState.muted ? '静音' : '麦' }}</button>
        <button class="call-round hangup" @tap="hangup">✕</button>
        <view style="width:108rpx"></view>
      </view>
      <button v-else class="call-round hangup" @tap="cancelCall">✕</button>
      <view class="call-caption">{{ status === 'calling' ? '正在等待对方接听…' : status === 'connecting' ? '请稍候，正在建立加密语音连接…' : '语音已接通' }}</view>
      <view class="call-note">不录音、不录屏、不转写、不保存；挂断即结束。</view>
      <view v-if="callState.error" class="call-error">{{ callState.error }}</view>
    </view>

    <view v-else-if="status === 'ringing'" class="call-main">
      <image v-if="peer?.avatarUrl" class="call-avatar" :src="peer.avatarUrl" mode="aspectFill" />
      <view v-else class="call-avatar avatar-text">{{ firstChar(name || peer?.nickname) }}</view>
      <view class="call-eyebrow" style="margin-top:22rpx">VOICE INVITATION</view>
      <view class="call-name">{{ peer?.nickname || callState.peerName || '同频的人' }}</view>
      <view class="call-status">向你发起语音邀请</view>
      <view class="call-actions" style="margin-top:60rpx">
        <view class="call-action-col"><button class="call-round hangup" @tap="rejectCall">✕</button><text class="call-caption">拒绝</text></view>
        <view class="call-action-col"><button class="call-round accept" @tap="acceptCall">✆</button><text class="call-caption">接听</text></view>
      </view>
      <view class="call-note">接通前不会使用你的麦克风。不录音、不转写、不保存，挂断即结束。</view>
      <view v-if="callState.error" class="call-error">{{ callState.error }}</view>
    </view>

    <view v-else class="call-main">
      <view class="call-mark">✆</view>
      <view class="call-name" style="margin-top:22rpx">通话已结束</view>
      <view class="call-status">没有留下通话记录。</view>
      <button class="btn btn-ghost" style="margin-top:36rpx;padding:14rpx 44rpx" @tap="goBack">返回</button>
    </view>
  </view>
</template>

<script>
import { api } from '../../api/index.js';
import { store } from '../../store/index.js';
import { call, callState } from '../../realtime/call.js';

export default {
  data() { return { id: '', name: '', peer: null, outgoing: false, starting: false, now: Date.now(), timer: null }; },
  computed: {
    callState() { return callState; },
    status() { return callState.status; },
    statusText() {
      if (this.status === 'calling') return '正在呼叫…';
      if (this.status === 'connecting') return '已接听，正在建立连接…';
      if (this.status === 'active') return '通话中';
      return this.starting ? '正在准备语音通话…' : '通话已结束';
    },
    clock() {
      if (!callState.startedAt) return '00:00';
      const seconds = Math.max(0, Math.floor((this.now - callState.startedAt) / 1000));
      return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
    }
  },
  onLoad(options) {
    if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
    this.id = String(options?.id || callState.peerId || '');
    this.name = options?.name ? decodeURIComponent(options.name) : (callState.peerName || '');
    this.outgoing = options?.outgoing === '1';
    this.timer = setInterval(() => { this.now = Date.now(); }, 500);
    if (this.id) api.users.getUserProfile(this.id).then(profile => { this.peer = profile; }).catch(() => {});
    if (this.outgoing) this.startOutgoing();
  },
  onUnload() {
    if (this.timer) clearInterval(this.timer);
    if (['calling', 'ringing', 'connecting', 'active'].includes(callState.status)) call.hangup();
  },
  methods: {
    firstChar(name) { return String(name || '人').slice(0, 1); },
    async startOutgoing() {
      this.starting = true;
      try { await call.start(this.id, this.name || '同频的人'); }
      finally { this.starting = false; }
    },
    acceptCall() { call.accept(); },
    async enableSound() { await call.enableRemoteAudio(); },
    onCallTap() { if (callState.audioBlocked) call.enableRemoteAudio(); },
    rejectCall() { call.reject(); },
    cancelCall() { call.hangup(); },
    hangup() { call.hangup(); },
    toggleMute() { call.toggleMute(); },
    back() {
      if (['calling', 'ringing', 'connecting', 'active'].includes(callState.status)) call.hangup();
      this.goBack();
    },
    goBack() {
      uni.navigateBack({ fail: () => uni.redirectTo({ url: '/pages/chat/chat?id=' + encodeURIComponent(this.id) }) });
    }
  }
};
</script>

<style>
.call-screen { min-height: 100vh; background: linear-gradient(180deg, #0c2922, #173d35); color: #fffdf7; padding: 0 40rpx 50rpx; text-align: center; }
.call-top { display: flex; align-items: center; justify-content: space-between; padding: calc(var(--status-bar-height) + 28rpx) 0 20rpx; }
.call-back { width: 68rpx; height: 68rpx; border-radius: 50%; background: rgba(255,255,255,.1); border: 1px solid rgba(255,255,255,.2); color: #fffdf7; display: flex; align-items: center; justify-content: center; font-size: 38rpx; }
.call-eyebrow { font-size: 21rpx; letter-spacing: 4rpx; opacity: .65; }
.call-main { display: flex; flex-direction: column; align-items: center; padding-top: 70rpx; }
.call-avatar { width: 236rpx; height: 236rpx; border-radius: 50%; border: 10rpx solid rgba(255,253,247,.16); background: #bfd9c8; display: flex; align-items: center; justify-content: center; font-size: 74rpx; color: #173d35; }
.call-name { font-family: Georgia, "Noto Serif SC", serif; font-size: 60rpx; font-weight: 700; line-height: 1.35; margin-top: 24rpx; }
.call-status { font-size: 26rpx; opacity: .65; margin-top: 8rpx; }
.call-clock { font-family: Georgia, serif; font-size: 52rpx; letter-spacing: 4rpx; margin-top: 22rpx; }
.call-muted { font-size: 23rpx; opacity: .65; margin-top: 10rpx; }
.call-actions { display: flex; align-items: center; justify-content: center; gap: 48rpx; margin-top: 80rpx; }
.call-action-col { display: flex; flex-direction: column; align-items: center; gap: 12rpx; }
.call-round { width: 128rpx; height: 128rpx; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,.13); color: #fffdf7; font-size: 40rpx; }
.call-round.hangup { background: #f0664d; color: #fffdf8; }
.call-round.accept { background: #bfd9c8; color: #173d35; }
.call-round.muted { background: #f0664d; }
.call-caption { font-size: 23rpx; opacity: .6; margin-top: 14rpx; }
.call-note { font-size: 22rpx; opacity: .5; line-height: 1.8; margin-top: 80rpx; padding: 0 30rpx; }
.call-error { margin-top: 26rpx; padding: 16rpx 20rpx; border-radius: 20rpx; background: rgba(240,102,77,.2); color: #ffd8d1; font-size: 24rpx; }
.call-mark { width: 140rpx; height: 140rpx; border-radius: 50%; background: rgba(255,255,255,.1); display: flex; align-items: center; justify-content: center; font-size: 60rpx; }
</style>

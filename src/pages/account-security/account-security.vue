<template>
  <view class="screen">
    <view class="topbar">
      <button class="back-btn" @tap="back">‹</button>
      <text class="top-title">账号安全</text>
      <view style="width:68rpx"></view>
    </view>
    <view class="page">
      <view v-if="error" class="form-error">{{ error }} <text class="link" @tap="load">重试</text></view>
      <view v-if="loading" class="loading">正在查看账号安全…</view>
      <template v-else-if="security">
        <view class="card">
          <text class="eyebrow">ACCOUNT</text>
          <view class="menu-row" style="border-bottom:0;padding-top:18rpx"><text>登录邮箱</text><text class="small muted">{{ security.emailMasked }}</text></view>
          <view class="menu-row" style="border-bottom:0"><text>邮箱验证</text><text class="small" :style="{ color: security.emailVerified ? '#3e6257' : '#d45742' }">{{ security.emailVerified ? '已验证' : '未验证' }}</text></view>
          <view class="menu-row" style="border-bottom:0"><text>密码修改</text><text class="small muted">{{ security.passwordChangedAt ? formatDate(security.passwordChangedAt) : '未修改过' }}</text></view>
        </view>
        <view v-if="restrictions?.restricted" class="form-error" style="margin-top:22rpx">
          你当前的账号受到限制，请前往网页版查看申诉进度。
        </view>
        <view class="section-title" style="margin-top:34rpx">登录设备</view>
        <view v-if="!(devices || []).length" class="small muted" style="padding:20rpx 0">暂无登录设备信息。</view>
        <view v-for="device in devices" :key="device.sessionId" class="card" style="margin-top:18rpx;padding:24rpx">
          <view class="row"><text class="moment-name">{{ device.deviceName || '未知设备' }}</text><text v-if="device.current" class="tag">当前设备</text></view>
          <view class="tiny muted" style="margin-top:6rpx">{{ device.loginLocation || '未知地点' }} · 登录 {{ formatDate(device.loginAt) }}</view>
        </view>
        <view v-if="deviceTotal > 3" class="row" style="justify-content:center;gap:16rpx;margin-top:18rpx">
          <button class="btn btn-ghost btn-sm" :disabled="devicesLoading || devicePage<=1" @tap="loadDevices(devicePage-1)">上一页</button>
          <text class="small muted">{{ devicePage }} / {{ deviceTotalPages }}</text>
          <button class="btn btn-ghost btn-sm" :disabled="devicesLoading || devicePage>=deviceTotalPages" @tap="loadDevices(devicePage+1)">下一页</button>
        </view>
        <button class="btn btn-ghost btn-block" style="margin-top:28rpx" @tap="goBlocklist">黑名单</button>
        <view class="notice">修改密码、退出全部设备等安全设置请在网页版管理。</view>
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
  data() { return { security: null, restrictions: null, devices: [], devicePage: 1, deviceTotal: 0, devicesLoading: false, loading: true, error: '' }; },
  computed: { deviceTotalPages() { return Math.max(1, Math.ceil((Number(this.deviceTotal) || 0) / 3)); } },
  onShow() { if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; } this.load(); },
  methods: {
    back() { uni.navigateBack(); },
    formatDate(value) {
      if (!value) return '';
      const d = new Date(value);
      return Number.isFinite(d.getTime()) ? `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '';
    },
    goBlocklist() { uni.navigateTo({ url: '/pages/blocklist/blocklist' }); },
    async load() {
      this.loading = true; this.error = '';
      try {
        const [security, page, restrictions] = await Promise.all([
          api.account.getAccountSecurity(),
          api.account.listLoginDevices({ pageNo: 1, pageSize: 3 }),
          api.account.getAccountRestrictions()
        ]);
        this.security = security; this.devices = page.items || []; this.devicePage = page.pageNo || 1; this.deviceTotal = Number(page.total || 0); this.restrictions = restrictions;
      } catch (e) { this.error = friendlyErrorMessage(e, '账号安全信息加载没有成功，请稍后再试'); }
      finally { this.loading = false; }
    },
    async loadDevices(page) {
      if (this.devicesLoading || page < 1 || page > this.deviceTotalPages) return;
      this.devicesLoading = true;
      try {
        const p = await api.account.listLoginDevices({ pageNo: page, pageSize: 3 });
        this.devices = p.items || []; this.devicePage = p.pageNo || page; this.deviceTotal = Number(p.total || 0);
      } catch (e) { uni.showToast({ title: friendlyErrorMessage(e, '登录设备加载失败'), icon: 'none' }); }
      finally { this.devicesLoading = false; }
    }
  }
};
</script>

<style>
page { background-color: #f5f0e6; }
</style>

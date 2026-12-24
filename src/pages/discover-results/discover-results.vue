<template>
  <view class="screen">
    <view class="topbar">
      <button class="back-btn" @tap="back">‹</button>
      <text class="top-title">{{ $t('同频推荐') }}</text>
      <view style="width:68rpx"></view>
    </view>
    <view class="page">
      <text class="eyebrow">MEET BY INTEREST</text>
      <view class="title" style="font-size:58rpx">{{ $t('今天，想和谁聊两句？') }}</view>
      <view class="small muted" style="margin:12rpx 0 28rpx">{{ $t('从共同兴趣开始，认识世界各地同频的人。') }}</view>
      <view class="search-box">
        <input class="input" v-model.trim="keyword" :placeholder="$t('搜索昵称或兴趣')" confirm-type="search" @confirm="search" />
        <button class="btn btn-dark btn-sm" @tap="search">{{ $t('搜索') }}</button>
      </view>
      <view v-if="tagId" class="row" style="margin-bottom:22rpx">
        <text class="tag"># {{ tagLabel || '兴趣话题' }}</text>
        <text class="link" @tap="clearTag">{{ $t('清除') }}</text>
      </view>
      <view v-if="error" class="form-error">{{ error }} <text class="link" @tap="search">重试</text></view>
      <view v-if="loading" class="loading">{{ $t('正在寻找同频的人…') }}</view>
      <template v-else-if="items.length">
        <view class="small muted" style="margin:0 0 8rpx">{{ $t('找到了 {total} 位').replace('{total}', total) }}</view>
        <view v-for="user in items" :key="user.userId" class="person-card" @tap="openProfile(user.userId)">
          <image v-if="user.avatarUrl" class="person-photo" :src="user.avatarUrl" mode="aspectFill" />
          <view v-else class="person-photo avatar-text">{{ firstChar(user.nickname) }}</view>
          <view class="person-info">
            <view class="row">
              <text class="person-name">{{ user.nickname || '同频的人' }}</text>
              <text v-if="user.age" class="person-age">{{ user.age }} {{ $t('岁') }}</text>
            </view>
            <view class="person-meta"><text v-if="user.online" class="online-dot"></text>{{ [user.cityName, user.countryName].filter(Boolean).join(' · ') || $t('在世界某个角落') }}</view>
            <view v-if="user.signature" class="person-sign">{{ user.signature }}</view>
            <view class="tags" style="margin-top:12rpx">
              <text v-for="tag in user.topInterests || []" :key="tag.tagId || tag.code" class="tag">{{ tag.displayName }}</text>
            </view>
          </view>
        </view>
        <view v-if="hasMore" class="center" style="margin-top:20rpx"><button class="btn btn-ghost btn-sm" :disabled="loadingMore" @tap="loadMore">{{ loadingMore ? '加载中…' : '加载更多' }}</button></view>
      </template>
      <view v-else class="empty"><text class="empty-title">{{ $t('还没有遇见同频的人') }}</text>{{ $t('换个关键词，或稍后再来看看。') }}</view>
      <view class="safe-bottom"></view>
    </view>
  </view>
</template>

<script>
import { api } from '../../api/index.js';
import { store } from '../../store/index.js';
import { friendlyErrorMessage } from '../../utils/errors.js';

export default {
  data() { return { tagId: '', tagLabel: '', keyword: '', items: [], total: 0, pageNo: 1, hasMore: false, loading: true, loadingMore: false, error: '' }; },
  onLoad(options) {
    this.tagId = options?.tagId ? decodeURIComponent(options.tagId) : '';
    this.tagLabel = options?.name ? decodeURIComponent(options.name) : '';
    this.keyword = options?.keyword ? decodeURIComponent(options.keyword) : '';
    this.search();
  },
  onReachBottom() { this.loadMore(); },
  methods: {
    back() { uni.navigateBack(); },
    firstChar(name) { return String(name || '同').slice(0, 1); },
    openProfile(userId) { uni.navigateTo({ url: '/pages/profile/profile?id=' + encodeURIComponent(userId) }); },
    clearTag() { this.tagId = ''; this.tagLabel = ''; this.search(); },
    search() { this.pageNo = 1; this.items = []; this.load(); },
    loadMore() { if (this.loading || this.loadingMore || !this.hasMore) return; this.pageNo += 1; this.load(true); },
    async load(append = false) {
      this.error = '';
      if (!append) this.loading = true;
      this.loadingMore = append;
      try {
        const body = { pageNo: this.pageNo, pageSize: 20 };
        if (this.keyword) body.keyword = this.keyword;
        if (this.tagId) body.interestTagIds = [this.tagId];
        const page = await api.discover.discoverUsers(body);
        this.items = append ? this.items.concat(page.items || []) : (page.items || []);
        this.total = Number(page.total || 0);
        this.hasMore = Boolean(page.hasMore);
      } catch (e) {
        if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
        this.error = friendlyErrorMessage(e, '加载没有成功，请稍后再试');
      } finally { this.loading = false; this.loadingMore = false; }
    }
  }
};
</script>

<style>
page { background-color: #f5f0e6; }
</style>

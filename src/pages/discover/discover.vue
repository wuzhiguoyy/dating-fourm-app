<template>
  <view class="screen">
    <view class="topbar">
      <view class="brand">
        <view class="brand-mark">◉</view>
        <text class="brand-name">soulmdo.com</text>
      </view>
      <button class="icon-circle" @tap="goResults">⌕</button>
    </view>

    <view class="page">
      <text class="eyebrow">DISCOVER · 发现</text>
      <view class="display">{{ $t('今天，想怎么') }}<br><text style="color:#d95e48">{{ $t('认识新的人？') }}</text></view>

      <view v-if="error" class="form-error">{{ error }} <text class="link" @tap="load">{{ $t('重试') }}</text></view>
      <view v-if="loading && !hall" class="loading">{{ $t('正在布置今天的相遇…') }}</view>

      <template v-else-if="hall">
        <view class="hall-count" @tap="goResults">
          <view class="hall-avatar-stack">
            <template v-for="(url, index) in avatars" :key="index">
              <image v-if="url" :src="url" mode="aspectFill" />
              <view v-else class="avatar-text">{{ index + 1 }}</view>
            </template>
          </view>
          <view class="hall-count-copy">
            <text class="small">{{ $t('已经注册') }}</text>
            <text class="num">{{ $t('{count} 人').replace('{count}', registeredCount) }}</text>
          </view>
          <text class="hall-count-arrow">›</text>
        </view>

        <view class="section-head">
          <view>
            <view class="section-title">{{ $t('同频雷达') }}</view>
            <view class="small muted">{{ $t('先从共同兴趣开始，看看今天会遇见谁。') }}</view>
          </view>
          <text class="link" @tap="goResults">{{ $t('看看全部') }}</text>
        </view>

        <scroll-view v-if="categoryOptions.length > 1" scroll-x class="chips" style="margin-top:24rpx">
          <view v-for="item in categoryOptions" :key="item.categoryCode" class="chip" :class="{ active: activeCategory === item.categoryCode }" @tap="selectCategory(item.categoryCode)">{{ item.displayName }}</view>
        </scroll-view>

        <view v-if="filteredTopics.length" class="topic-grid">
          <view v-for="topic in filteredTopics" :key="topic.topicId" class="topic-card" @tap="goTopic(topic)">
            <text class="eyebrow">{{ topic.categoryCode || 'TODAY' }}</text>
            <text class="topic-title">{{ topic.title }}</text>
            <text class="topic-meta"># {{ topic.tag?.displayName || $t('兴趣话题') }} · {{ $t('点开遇见同频的人') }}</text>
          </view>
        </view>
        <view v-else class="empty" style="margin-bottom:32rpx">{{ $t('这个话题还没有开场，看看别处吧。') }}</view>

        <view class="section-head">
          <view>
            <view class="section-title">{{ $t('可能同频的人') }}</view>
            <view class="small muted">{{ $t('按共同兴趣，慢慢认识。') }}</view>
          </view>
        </view>

        <view v-if="users.length">
          <view v-for="user in users" :key="user.userId" class="person-card" @tap="openProfile(user.userId)">
            <image v-if="user.avatarUrl" class="person-photo" :src="user.avatarUrl" mode="aspectFill" />
            <view v-else class="person-photo avatar-text">{{ firstChar(user.nickname) }}</view>
            <view class="person-info">
              <view class="row">
                <text class="person-name">{{ user.nickname || '同频的人' }}</text>
                <text v-if="user.age" class="person-age">{{ user.age }} {{ $t('岁') }}</text>
              </view>
              <view class="person-meta">
                <text v-if="user.online" class="online-dot"></text>{{ locationOf(user) }}
              </view>
              <view v-if="user.signature" class="person-sign">{{ user.signature }}</view>
              <view class="tags" style="margin-top:12rpx">
                <text v-for="tag in user.topInterests || []" :key="tag.tagId || tag.code" class="tag">{{ tag.displayName }}</text>
                <text v-if="user.commonInterestCount" class="tag">{{ $t('共同兴趣') }} {{ user.commonInterestCount }}</text>
              </view>
            </view>
          </view>
        </view>
        <view v-else class="empty"><text class="empty-title">{{ $t('还没有遇见同频的人') }}</text>{{ $t('换个时间再来看看，或者先看看话题。') }}</view>
        <view v-if="users.length" class="center" style="margin-top:16rpx">
          <button v-if="hasMore" class="btn btn-ghost btn-sm" :disabled="loadingMore" @tap="loadMore">{{ loadingMore ? $t('加载中…') : $t('加载更多') }}</button>
          <text v-else class="tiny muted">{{ $t('已经看到今天的全部推荐') }}</text>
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
  data() {
    return { hall: null, users: [], activeCategory: '', loading: true, loadingMore: false, error: '', pageNo: 1, hasMore: false };
  },
  computed: {
    avatars() { return (this.hall?.todayPreviewAvatarUrls || []).slice(0, 3); },
    registeredCount() {
      const n = Number(this.hall?.registeredUserCount ?? this.hall?.todayActiveCount ?? 0);
      return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    },
    categoryOptions() {
      return [{ categoryCode: '', displayName: this.$t('全部') }, ...(this.hall?.topicCategories || [])];
    },
    filteredTopics() {
      const topics = this.hall?.topics || [];
      return this.activeCategory ? topics.filter(t => t.categoryCode === this.activeCategory) : topics;
    }
  },
  onShow() {
    if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
    if (store.user?.onboardingCompleted === false) { uni.reLaunch({ url: '/pages/onboarding/onboarding' }); return; }
    this.load();
  },
  async onPullDownRefresh() {
    await this.load();
    uni.stopPullDownRefresh();
  },
  methods: {
    firstChar(name) { return String(name || '同').slice(0, 1); },
    locationOf(user) { return [user.cityName, user.countryName].filter(Boolean).join(' · ') || this.$t('在世界某个角落'); },
    selectCategory(code) { this.activeCategory = code; },
    goResults() { uni.navigateTo({ url: '/pages/discover-results/discover-results' }); },
    goTopic(topic) {
      const q = ['tagId=' + encodeURIComponent(topic.tag?.tagId || ''), 'name=' + encodeURIComponent(topic.tag?.displayName || topic.title || '')].join('&');
      uni.navigateTo({ url: '/pages/discover-results/discover-results?' + q });
    },
    openProfile(userId) { uni.navigateTo({ url: '/pages/profile/profile?id=' + encodeURIComponent(userId) }); },
    async loadMore() {
      if (this.loadingMore || !this.hasMore) return;
      this.loadingMore = true;
      try {
        const page = await api.discover.discoverUsers({ pageNo: this.pageNo + 1, pageSize: 6 });
        this.pageNo += 1;
        this.users = this.users.concat(page.items || []);
        this.hasMore = Boolean(page.hasMore);
      } catch (e) { this.error = friendlyErrorMessage(e, '加载没有成功，请稍后再试'); }
      finally { this.loadingMore = false; }
    },
    async load() {
      this.error = '';
      if (!this.hall) this.loading = true;
      try {
        const [hall, page] = await Promise.all([
          api.discover.getDiscoverHall(),
          api.discover.discoverUsers({ pageNo: 1, pageSize: 6 })
        ]);
        this.hall = hall;
        this.users = page.items || [];
        this.pageNo = 1;
        this.hasMore = Boolean(page.hasMore);
      } catch (e) {
        if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
        this.error = friendlyErrorMessage(e, '加载没有成功，请稍后再试');
      } finally { this.loading = false; }
    }
  }
};
</script>

<style>
page { background-color: #f5f0e6; }
</style>

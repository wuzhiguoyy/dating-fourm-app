<template>
  <view class="screen">
    <view class="topbar">
      <view class="brand">
        <view class="brand-mark">◉</view>
        <text class="brand-name">soulmdo.com</text>
      </view>
      <view class="row" style="gap:10rpx">
        <button class="icon-circle" style="position:relative" @tap="goNotifications">◉<text v-if="unread" style="position:absolute;top:-4rpx;right:-4rpx;min-width:26rpx;height:26rpx;line-height:26rpx;padding:0 4rpx;border-radius:999rpx;background:#f0664d;color:#fff;font-size:18rpx;text-align:center">{{ unread > 99 ? '99+' : unread }}</text></button>
        <button class="icon-circle" @tap="goPublish">＋</button>
      </view>
    </view>
    <view class="page">
      <text class="eyebrow">MOMENTS · 动态</text>
      <view class="display" style="font-size:62rpx">此刻，岛上<br>正在发生。</view>
      <view class="feed-tabs">
        <view v-for="tab in tabs" :key="tab.value" class="feed-tab" :class="{ active: feedTab === tab.value }" @tap="selectTab(tab.value)">{{ $t(tab.label) }}</view>
      </view>
      <view class="search-box">
        <input class="input" v-model.trim="keyword" :placeholder="$t('搜索动态、作者或兴趣')" confirm-type="search" @confirm="search" />
        <button class="btn btn-dark btn-sm" @tap="search">{{ $t('搜索') }}</button>
      </view>
      <view v-if="error" class="form-error">{{ error }} <text class="link" @tap="reload">{{ $t('重试') }}</text></view>
      <view v-if="loading && !items.length" class="loading">{{ $t('加载动态中…') }}</view>
      <template v-else-if="items.length">
        <view v-for="item in items" :key="item.momentId" class="moment-card" @tap="openDetail(item)">
          <view class="moment-head">
            <image v-if="item.author?.avatarUrl" class="avatar" :src="item.author.avatarUrl" mode="aspectFill" />
            <view v-else class="avatar avatar-text">{{ firstChar(item.author?.nickname) }}</view>
            <view class="grow">
              <view class="moment-name">{{ item.author?.nickname || '同频的人' }}</view>
              <view class="moment-time">{{ timeAgo(item.publishedAt) }}<text v-if="item.locationName"> · {{ item.locationName }}</text></view>
            </view>
          </view>
          <view v-if="item.title" class="moment-title">{{ item.title }}</view>
          <view v-if="item.content" class="moment-content">{{ item.content }}</view>
          <view v-if="item.images && item.images.length" class="moment-images">
            <image v-for="(image, index) in item.images" :key="image.mediaId || index" class="moment-image" :class="{ single: item.images.length === 1 }" :src="image.url" mode="aspectFill" />
          </view>
          <view v-if="item.video?.url" class="moment-video-wrap" :style="videoWrapStyle(item)" @tap.stop>
            <video class="moment-video" :src="item.video.url" controls playsinline object-fit="contain" @loadedmetadata="onVideoMeta($event, item)"></video>
          </view>
          <view class="moment-foot">
            <view class="react" :class="{ liked: item.likedByMe }" @tap.stop="toggleLike(item)">♡ {{ item.likeCount || 0 }}</view>
            <view class="react">{{ $t('评论') }} {{ item.commentCount || 0 }}</view>
            <view class="react">{{ $t('浏览') }} {{ item.viewCount || 0 }}</view>
            <view v-if="isMine(item)" class="react" style="color:#d45742" @tap.stop="removeMoment(item)">{{ deletingMomentId === item.momentId ? '删除中…' : '删除' }}</view>
          </view>
        </view>
        <view class="center">
          <button v-if="hasMore" class="btn btn-ghost btn-sm" :disabled="loadingMore" @tap="loadMore">{{ loadingMore ? $t('加载中…') : $t('加载更多') }}</button>
          <text v-else class="tiny muted">{{ $t('已经看到这里了') }}</text>
        </view>
      </template>
      <view v-else class="empty">
        <text class="empty-title">{{ keyword ? $t('没有找到相关动态') : $t('这里还很安静') }}</text>
        {{ keyword ? $t('换个词再试试，或者看看最新。') : $t('发布第一条动态，让同频的人看见你。') }}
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
import { probeVideoAspect } from '../../utils/video.js';

export default {
  data() {
    return {
      tabs: [{ value: 'RECOMMENDED', label: '推荐' }, { value: 'LATEST', label: '最新' }, { value: 'CITY', label: '同城' }],
      feedTab: 'LATEST', keyword: '', items: [], pageNo: 1, hasMore: false, loading: true, loadingMore: false, error: '', videoRatios: {}, deletingMomentId: ''
    };
  },
  computed: { unread() { return Number(store.unread || 0); } },
  onShow() {
    if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
    this.refreshUnread();
    this.reload();
  },
  async onPullDownRefresh() { await this.reload(); uni.stopPullDownRefresh(); },
  methods: {
    timeAgo,
    firstChar(name) { return String(name || '人').slice(0, 1); },
    isMine(item) { return Boolean(item?.author?.userId && store.user?.userId && String(item.author.userId) === String(store.user.userId)); },
    videoKey(item) { return String(item.video?.mediaId || item.momentId || ''); },
    videoRatioOf(item) {
      const known = this.videoRatios[this.videoKey(item)];
      if (known > 0) return known;
      const w = Number(item.video?.widthPx);
      const h = Number(item.video?.heightPx);
      return w > 0 && h > 0 ? w / h : 16 / 9;
    },
    videoWrapStyle(item) { return { paddingTop: (100 / this.videoRatioOf(item)) + '%' }; },
    onVideoMeta(event, item) {
      const detail = event?.detail || {};
      const w = Number(detail.width || event?.target?.videoWidth);
      const h = Number(detail.height || event?.target?.videoHeight);
      if (!(w > 0 && h > 0)) return;
      this.videoRatios = { ...this.videoRatios, [this.videoKey(item)]: Math.max(0.2, Math.min(5, w / h)) };
    },
    probeVideoRatios(items) {
      for (const item of items) {
        if (!item.video?.url) continue;
        if (Number(item.video.widthPx) > 0 && Number(item.video.heightPx) > 0) continue;
        const key = this.videoKey(item);
        if (this.videoRatios[key]) continue;
        probeVideoAspect(item.video.url).then(ratio => {
          if (ratio > 0) this.videoRatios = { ...this.videoRatios, [key]: ratio };
        });
      }
    },
    goNotifications() { uni.navigateTo({ url: '/pages/notifications/notifications' }); },
    refreshUnread() {
      api.notifications.getUnreadCount().then(result => { store.unread = Number(result?.count || 0); }).catch(() => {});
    },
    goPublish() { uni.navigateTo({ url: '/pages/publish-type/publish-type' }); },
    openDetail(item) { uni.navigateTo({ url: '/pages/moment-detail/moment-detail?id=' + encodeURIComponent(item.momentId) }); },
    selectTab(value) { if (this.feedTab === value) return; this.feedTab = value; this.reload(); },
    search() { this.reload(); },
    reload() { this.pageNo = 1; return this.load(false); },
    async loadMore() {
      if (this.loadingMore || !this.hasMore) return;
      this.loadingMore = true;
      await this.load(true);
      this.loadingMore = false;
    },
    async load(append) {
      this.error = '';
      if (!append) this.loading = true;
      try {
        const query = { feedTab: this.feedTab, pageNo: append ? this.pageNo + 1 : 1, pageSize: 20 };
        if (this.keyword) query.keyword = this.keyword;
        const page = await api.moments.listMoments(query);
        if (append) {
          this.pageNo += 1;
          this.items = this.items.concat(page.items || []);
        } else {
          this.pageNo = 1;
          this.items = page.items || [];
        }
        this.hasMore = Boolean(page.hasMore);
        this.probeVideoRatios(this.items);
      } catch (e) {
        if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
        this.error = friendlyErrorMessage(e, '动态加载没有成功，请稍后再试');
      } finally { this.loading = false; }
    },
    async toggleLike(item) {
      try {
        const res = item.likedByMe ? await api.moments.unlikeMoment(item.momentId) : await api.moments.likeMoment(item.momentId);
        item.likedByMe = res?.liked ?? !item.likedByMe;
        item.likeCount = res?.likeCount ?? item.likeCount;
      } catch (e) { uni.showToast({ title: friendlyErrorMessage(e, '操作没有成功，请稍后再试'), icon: 'none' }); }
    },
    async removeMoment(item) {
      if (!item || this.deletingMomentId) return;
      const confirmed = await new Promise(resolve => uni.showModal({
        title: '删除动态', content: '删除后无法恢复，确定删除吗？', confirmText: '删除', confirmColor: '#d45742',
        success: result => resolve(Boolean(result.confirm)), fail: () => resolve(false)
      }));
      if (!confirmed) return;
      this.deletingMomentId = item.momentId;
      try {
        await api.moments.deleteMoment(item.momentId);
        this.items = this.items.filter(row => row.momentId !== item.momentId);
        uni.showToast({ title: '动态已删除', icon: 'success' });
      } catch (e) {
        uni.showToast({ title: friendlyErrorMessage(e, '删除没有成功，请稍后再试'), icon: 'none' });
      } finally { this.deletingMomentId = ''; }
    }
  }
};
</script>

<style>
page { background-color: #f5f0e6; }
</style>

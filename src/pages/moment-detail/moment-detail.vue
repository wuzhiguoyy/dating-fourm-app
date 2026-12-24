<template>
  <view class="screen">
    <view class="topbar">
      <button class="back-btn" @tap="back">‹</button>
      <text class="top-title">动态详情</text>
      <text v-if="isMine" class="link" @tap="deleteMoment">{{ deleting ? '删除中…' : '删除' }}</text>
      <text v-else class="link" @tap="goReport">举报</text>
    </view>
    <view class="page">
      <view v-if="error" class="form-error">{{ error }} <text class="link" @tap="load">重试</text></view>
      <view v-if="loading && !moment" class="loading">正在打开这条动态…</view>
      <template v-else-if="moment">
        <view class="moment-card" style="margin-top:16rpx">
          <view class="detail-author">
            <image v-if="moment.author?.avatarUrl" class="avatar" :src="moment.author.avatarUrl" mode="aspectFill" />
            <view v-else class="avatar avatar-text">{{ firstChar(moment.author?.nickname) }}</view>
            <view class="grow">
              <view class="moment-name">{{ moment.author?.nickname || '同频的人' }}</view>
              <view class="moment-time">{{ timeAgo(moment.publishedAt) }}<text v-if="moment.locationName"> · {{ moment.locationName }}</text></view>
            </view>
          </view>
          <view v-if="moment.title" class="moment-title">{{ moment.title }}</view>
          <view v-if="moment.content" class="moment-content">{{ moment.content }}</view>
          <view v-if="moment.images && moment.images.length" class="moment-images">
            <image v-for="(image, index) in moment.images" :key="image.mediaId || index" class="moment-image" :class="{ single: moment.images.length === 1 }" :src="image.url" mode="aspectFill" />
          </view>
          <view v-if="moment.video?.url" class="moment-video-wrap" :style="videoWrapStyle">
            <video class="moment-video" :src="moment.video.url" controls playsinline object-fit="contain" @loadedmetadata="onVideoMeta"></video>
          </view>
          <view class="moment-foot">
            <view class="react" :class="{ liked: moment.likedByMe }" @tap="toggleLike">♡ {{ moment.likeCount || 0 }}</view>
            <view class="react">评论 {{ moment.commentCount || 0 }}</view>
            <view class="react">浏览 {{ moment.viewCount || 0 }}</view>
          </view>
        </view>

        <view class="section-title" style="margin-top:34rpx">评论</view>
        <view v-if="!(comments || []).length" class="small muted" style="padding:22rpx 0">还没有评论，来说点什么吧。</view>
        <view v-for="comment in comments" :key="comment.commentId" class="comment-card">
          <view class="comment-head">
            <image v-if="comment.author?.avatarUrl" class="avatar" style="width:56rpx;height:56rpx" :src="comment.author.avatarUrl" mode="aspectFill" />
            <view v-else class="avatar avatar-text" style="width:56rpx;height:56rpx;font-size:23rpx">{{ firstChar(comment.author?.nickname) }}</view>
            <text class="moment-name">{{ comment.author?.nickname || '同频的人' }}</text>
          </view>
          <view class="comment-content">{{ comment.content }}</view>
          <view class="comment-meta">{{ timeAgo(comment.createdAt) }}</view>
          <view v-for="reply in comment.replies || []" :key="reply.commentId" class="comment-card" style="margin-left:52rpx;padding-bottom:8rpx">
            <view class="comment-content">{{ reply.author?.nickname || '同频的人' }}：{{ reply.content }}</view>
            <view class="comment-meta">{{ timeAgo(reply.createdAt) }}</view>
          </view>
        </view>

        <view class="comment-input-row">
          <input class="input" v-model.trim="commentText" maxlength="300" placeholder="写下你的评论…" confirm-type="send" @confirm="sendComment" />
          <button class="btn btn-primary btn-sm" :disabled="sendingComment || !commentText" @tap="sendComment">{{ sendingComment ? '…' : '发送' }}</button>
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
import { timeAgo } from '../../utils/format.js';
import { probeVideoAspect } from '../../utils/video.js';

export default {
  data() { return { id: '', moment: null, comments: [], loading: true, error: '', commentText: '', sendingComment: false, videoRatio: 0, deleting: false }; },
  computed: {
    isMine() {
      return Boolean(this.moment?.author?.userId && store.user?.userId
        && String(this.moment.author.userId) === String(store.user.userId));
    },
    videoWrapStyle() {
      const video = this.moment?.video || {};
      const known = this.videoRatio || (Number(video.widthPx) > 0 && Number(video.heightPx) > 0 ? Number(video.widthPx) / Number(video.heightPx) : 0) || 16 / 9;
      return { paddingTop: (100 / known) + '%' };
    }
  },
  onLoad(options) { this.id = String(options?.id || ''); this.load(); },
  methods: {
    timeAgo,
    back() { uni.navigateBack(); },
    firstChar(name) { return String(name || '人').slice(0, 1); },
    onVideoMeta(event) {
      const detail = event?.detail || {};
      const w = Number(detail.width || event?.target?.videoWidth);
      const h = Number(detail.height || event?.target?.videoHeight);
      if (w > 0 && h > 0) this.videoRatio = Math.max(0.2, Math.min(5, w / h));
    },
    probeVideoRatio(url) {
      if (!url) return;
      probeVideoAspect(url).then(ratio => { if (ratio > 0) this.videoRatio = ratio; });
    },
    goReport() { uni.navigateTo({ url: '/pages/report/report?type=MOMENT&id=' + encodeURIComponent(this.id) }); },
    async deleteMoment() {
      if (!this.moment || this.deleting) return;
      const confirmed = await new Promise(resolve => uni.showModal({
        title: '删除动态', content: '删除后无法恢复，确定删除吗？', confirmText: '删除', confirmColor: '#d45742',
        success: result => resolve(Boolean(result.confirm)), fail: () => resolve(false)
      }));
      if (!confirmed) return;
      this.deleting = true;
      try {
        await api.moments.deleteMoment(this.id);
        uni.showToast({ title: '动态已删除', icon: 'success' });
        setTimeout(() => {
          if (getCurrentPages().length > 1) uni.navigateBack();
          else uni.reLaunch({ url: '/pages/moments/moments' });
        }, 350);
      } catch (e) {
        uni.showToast({ title: friendlyErrorMessage(e, '删除没有成功，请稍后再试'), icon: 'none' });
        this.deleting = false;
      }
    },
    async load() {
      if (!this.id) { this.loading = false; this.error = '没有找到这条动态'; return; }
      this.loading = true; this.error = '';
      try {
        const [moment, page] = await Promise.all([
          api.moments.getMomentDetail(this.id),
          api.comments.listComments(this.id, { pageNo: 1, pageSize: 50 })
        ]);
        this.videoRatio = 0;
        this.moment = moment;
        if (moment.video?.url) this.probeVideoRatio(moment.video.url);
        this.comments = page.items || [];
      } catch (e) {
        if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
        this.error = friendlyErrorMessage(e, '暂时打不开这条动态');
      } finally { this.loading = false; }
    },
    async toggleLike() {
      if (!this.moment) return;
      try {
        const res = this.moment.likedByMe ? await api.moments.unlikeMoment(this.id) : await api.moments.likeMoment(this.id);
        this.moment.likedByMe = res?.liked ?? !this.moment.likedByMe;
        this.moment.likeCount = res?.likeCount ?? this.moment.likeCount;
      } catch (e) { uni.showToast({ title: friendlyErrorMessage(e, '操作没有成功，请稍后再试'), icon: 'none' }); }
    },
    async sendComment() {
      if (this.sendingComment || !this.commentText) return;
      this.sendingComment = true;
      try {
        const comment = await api.comments.createComment(this.id, { content: this.commentText });
        this.comments = [comment, ...this.comments];
        this.moment.commentCount = (this.moment.commentCount || 0) + 1;
        this.commentText = '';
      } catch (e) { uni.showToast({ title: friendlyErrorMessage(e, '评论没有发出去，请稍后再试'), icon: 'none' }); }
      finally { this.sendingComment = false; }
    }
  }
};
</script>

<style>
page { background-color: #f5f0e6; }
</style>

<template>
  <view class="screen">
    <view class="topbar">
      <button class="back-btn" @tap="back">‹</button>
      <text class="top-title">发布</text>
      <view style="width:68rpx"></view>
    </view>
    <view class="page">
      <text class="eyebrow">WHAT TO SHARE</text>
      <view class="title" style="font-size:58rpx">想发布什么？</view>
      <view class="small muted" style="margin:12rpx 0 28rpx">先选一种内容类型，再进入对应的发布页。</view>
      <view class="post-type-list">
        <view class="post-type-card" @tap="go('image')">
          <view class="post-type-icon image">▧</view>
          <view class="post-type-copy">
            <view class="post-type-en">PHOTO POST</view>
            <view class="post-type-title">图片发布</view>
            <view class="post-type-desc">上传最多 9 张照片，配一句话记录此刻。</view>
          </view>
          <text class="post-type-arrow">›</text>
        </view>
        <view class="post-type-card" @tap="go('article')">
          <view class="post-type-icon article">Aa</view>
          <view class="post-type-copy">
            <view class="post-type-en">ARTICLE</view>
            <view class="post-type-title">文章发布</view>
            <view class="post-type-desc">写下长一点的文字，分享一个故事或想法。</view>
          </view>
          <text class="post-type-arrow">›</text>
        </view>
        <view class="post-type-card" @tap="go('video')">
          <view class="post-type-icon video">▶</view>
          <view class="post-type-copy">
            <view class="post-type-en">VIDEO POST</view>
            <view class="post-type-title">视频发布</view>
            <view class="post-type-desc">选择 1 个不超过 50MB 的视频，不用再上传图片。</view>
          </view>
          <text class="post-type-arrow">›</text>
        </view>
      </view>
      <view class="notice" style="margin-top:28rpx">选好后，在发布页返回就可以换一个类型。</view>
      <view class="safe-bottom"></view>
    </view>
  </view>
</template>

<script>
export default {
  methods: {
    back() { uni.navigateBack(); },
    go(type) { uni.navigateTo({ url: '/pages/publish/publish?type=' + type }); }
  }
};
</script>

<style>
.post-type-list { display: flex; flex-direction: column; gap: 18rpx; }
.post-type-card { display: flex; align-items: center; gap: 22rpx; padding: 30rpx 24rpx; border: 1px solid rgba(23,61,53,.12); border-radius: 32rpx; background: #fffdf7; box-shadow: 0 8rpx 30rpx rgba(23,61,53,.04); }
.post-type-icon { display: flex; align-items: center; justify-content: center; flex: none; width: 90rpx; height: 90rpx; border-radius: 28rpx; font-family: Georgia, "Noto Serif SC", serif; font-size: 42rpx; font-weight: 700; line-height: 1; }
.post-type-icon.image { background: #f5dfc6; color: #9a5b39; }
.post-type-icon.article { background: #dfe9d5; color: #47684b; }
.post-type-icon.video { background: #f2d9d4; color: #994b42; font-size: 32rpx; padding-left: 4rpx; }
.post-type-copy { flex: 1; min-width: 0; }
.post-type-en { font-size: 18rpx; font-weight: 800; letter-spacing: 3rpx; color: #9a8273; text-transform: uppercase; }
.post-type-title { margin: 4rpx 0 2rpx; font-family: Georgia, "Noto Serif SC", serif; font-size: 37rpx; font-weight: 700; line-height: 1.4; color: #17352f; }
.post-type-desc { font-size: 22rpx; line-height: 1.7; color: #6f8178; }
.post-type-arrow { flex: none; font-size: 42rpx; color: #c07a63; }
</style>

<template>
  <view class="screen">
    <view class="topbar">
      <button class="back-btn" @tap="back">‹</button>
      <text class="top-title">{{ pageTitle }}</text>
      <view style="width:68rpx"></view>
    </view>
    <view v-if="isValidType" class="page">
      <text class="eyebrow">SHARE A MOMENT</text>
      <view class="title" style="font-size:58rpx">{{ headline }}</view>
      <view v-if="tip" class="publish-tip">{{ tip }}</view>

      <template v-if="postType === 'image'">
        <view class="pub-images">
          <view v-for="(image, index) in images" :key="image.mediaId" class="pub-image-item">
            <image class="pub-image" :src="image.url" mode="aspectFill" />
            <button class="pub-image-remove" aria-label="移除图片" @tap="removeImage(index)">×</button>
          </view>
          <button v-if="images.length < 9" class="pub-image-add" :disabled="uploadingImages" @tap="chooseImages">
            <text style="font-size:48rpx;line-height:1">{{ uploadingImages ? '…' : '＋' }}</text>
            <text class="tiny muted">{{ uploadingImages ? '上传中…' : '添加图片' }}</text>
          </button>
        </view>
        <view class="tiny muted" style="margin:-8rpx 0 22rpx">{{ images.length }} / 9 · 图片选择后会上传到你的动态</view>
      </template>

      <template v-if="postType === 'video'">
        <view class="pub-video-area">
          <view v-if="video" class="pub-video-preview">
            <video class="pub-video" :src="video.url" controls playsinline object-fit="cover"></video>
            <button class="pub-video-remove" aria-label="移除视频" @tap="removeVideo">×</button>
          </view>
          <button v-else class="pub-video-add" :disabled="uploadingVideo" @tap="chooseVideo">
            {{ uploadingVideo ? '视频上传中 ' + videoUploadPercent + '%' : '＋ 添加视频' }}
          </button>
          <view v-if="uploadingVideo" class="pub-video-progress"><view :style="{ width: videoUploadPercent + '%' }"></view></view>
          <view v-if="videoResumeHint && !uploadingVideo" class="tiny muted" style="margin-top:10rpx">视频上传中断了，重新选择同一个视频可继续上传。</view>
        </view>
      </template>

      <view v-if="postType === 'article'" class="field">
        <text class="field-label">文章标题</text>
        <input class="input article-title-input" v-model.trim="title" maxlength="100" placeholder="请输入文章标题" />
      </view>
      <view class="field">
        <text v-if="postType === 'article'" class="field-label">文章内容</text>
          <textarea class="input-area" :class="{ 'article-area': postType === 'article' }" v-model="content" :maxlength="contentLimit" :placeholder="contentPlaceholder" :show-confirm-bar="false"></textarea>
          <view class="tiny muted center">{{ content.length }} / {{ contentLimit }}</view>
      </view>

      <view class="field">
        <text class="field-label">添加地点（可选）</text>
        <view class="location-row">
          <input class="input" v-model.trim="locationName" maxlength="100" placeholder="例如：上海 · 徐汇" />
          <!-- #ifdef APP-PLUS -->
          <button class="btn btn-ghost btn-sm location-btn" :disabled="locating" @tap="locateCurrent">{{ locating ? '定位中…' : '获取当前位置' }}</button>
          <!-- #endif -->
        </view>
        <text v-if="locationError" class="form-error">{{ locationError }}</text>
      </view>
      <view v-if="error" class="form-error">{{ error }}</view>
      <button class="btn btn-primary btn-block" :disabled="saving || uploadingImages || uploadingVideo || !canSubmit" @tap="submit">{{ saving ? '发布中…' : submitLabel }}</button>
      <view class="notice">友善表达，让分享更自在。</view>
      <view class="safe-bottom"></view>
    </view>
    <view v-else class="page"><view class="loading">正在打开发布类型选择…</view></view>
  </view>
</template>

<script>
import { api } from '../../api/index.js';
import { store } from '../../store/index.js';
import { friendlyErrorMessage } from '../../utils/errors.js';
import { uploadImage, uploadVideo, clearVideoUploadResume } from '../../api/upload.js';

const TIANDITU_TK = '985bd93cfe7d1d0590d0c54886c78d38';

function requestLocationPermission() {
  // #ifdef APP-PLUS
  return new Promise((resolve, reject) => {
    if (!plus?.android?.requestPermissions) { resolve(); return; }
    plus.android.requestPermissions(
      ['android.permission.ACCESS_FINE_LOCATION', 'android.permission.ACCESS_COARSE_LOCATION'],
      result => {
        if ((result.granted || []).length) resolve();
        else reject(new Error('location permission denied'));
      },
      () => reject(new Error('location permission denied'))
    );
  });
  // #endif
  // #ifndef APP-PLUS
  return Promise.resolve();
  // #endif
}

function isLocationServiceEnabled() {
  // #ifdef APP-PLUS
  try {
    const Context = plus.android.importClass('android.content.Context');
    const main = plus.android.runtimeMainActivity();
    const locationManager = main.getSystemService(Context.LOCATION_SERVICE);
    plus.android.importClass(locationManager);
    if (locationManager && typeof locationManager.isLocationEnabled === 'function') {
      return locationManager.isLocationEnabled();
    }
    if (locationManager && typeof locationManager.isProviderEnabled === 'function') {
      return locationManager.isProviderEnabled('gps') || locationManager.isProviderEnabled('network');
    }
  } catch (_) {}
  // #endif
  return true;
}

const POST_TYPES = {
  image: {
    title: '图片发布',
    headline: '此刻，想分享哪些画面？',
    tip: '图片发布：最多 9 张图片，可配文字与地点。',
    placeholder: '给这组照片配一句话，记录下此刻…'
  },
  article: {
    title: '文章发布',
    headline: '此刻，想写下什么？',
        tip: '文章发布：填写标题和正文，正文最多 5000 字。',
    placeholder: '写下你的文章内容，分享一个故事、一个想法或一段心情…'
  },
  video: {
    title: '视频发布',
    headline: '此刻，想记录哪个瞬间？',
      tip: '',
    placeholder: '给视频配句话（可选）…'
  }
};

function newClientId() {
  return 'm-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12);
}

export default {
  data() {
    return {
      postType: '', title: '', content: '', locationName: '', locating: false, locationError: '', images: [], uploadingImages: false, saving: false, error: '', clientId: newClientId(),
      video: null, uploadingVideo: false, videoUploadPercent: 0, videoResumeHint: false
    };
  },
  computed: {
    typeMeta() { return POST_TYPES[this.postType] || null; },
    isValidType() { return Boolean(this.typeMeta); },
    pageTitle() { return this.typeMeta?.title || '发布'; },
    headline() { return this.typeMeta?.headline || ''; },
    tip() { return this.typeMeta?.tip || ''; },
    contentPlaceholder() { return this.typeMeta?.placeholder || ''; },
    contentLimit() { return this.postType === 'article' ? 5000 : 1000; },
    canSubmit() {
      if (this.postType === 'image') return this.images.length > 0;
      if (this.postType === 'article') return Boolean(this.title.trim() && this.content.trim());
      if (this.postType === 'video') return Boolean(this.video);
      return false;
    },
    submitLabel() {
      return this.postType === 'image' ? '发布图片' : this.postType === 'article' ? '发布文章' : this.postType === 'video' ? '发布视频' : '发布';
    }
  },
  onLoad(options) {
    const type = options?.type || '';
    if (POST_TYPES[type]) this.postType = type;
    else uni.redirectTo({ url: '/pages/publish-type/publish-type' });
  },
  methods: {
    back() { uni.navigateBack(); },
    async locateCurrent() {
      if (this.locating) return;
      this.locating = true;
      this.locationError = '';
      try {
        await requestLocationPermission();
        if (!isLocationServiceEnabled()) {
          this.locationError = '请先在手机下拉菜单或系统设置中打开「位置信息」后重试';
          return;
        }
        const pos = await new Promise((resolve, reject) => {
          uni.getLocation({ type: 'wgs84', geocode: false, success: resolve, fail: reject });
        });
        const lon = Number(pos.longitude);
        const lat = Number(pos.latitude);
        if (!Number.isFinite(lon) || !Number.isFinite(lat)) throw new Error('定位没有返回坐标');
        const geo = await new Promise((resolve, reject) => {
          uni.request({
            url: 'https://api.tianditu.gov.cn/geocoder',
            method: 'GET',
            data: { postStr: JSON.stringify({ lon, lat, ver: 1 }), type: 'geocode', tk: TIANDITU_TK },
            success: r => {
              if (r.statusCode !== 200) reject(new Error('地址解析请求失败'));
              else resolve(r.data);
            },
            fail: reject
          });
        });
        if (!geo || String(geo.status) !== '0' || !geo.result) {
          this.locationError = geo?.msg ? '地址解析失败：' + geo.msg : '没有解析到地址，请手动填写地点';
          return;
        }
        const addr = geo.result.addressComponent || {};
        const city = String(addr.city || addr.province || '').trim();
        const district = String(addr.county || '').trim();
        let label = [city, district].filter(Boolean).join(' · ');
        if (!label) label = String(geo.result.formatted_address || '').trim();
        if (!label) {
          this.locationError = '没有解析到地址，请手动填写地点';
          return;
        }
        this.locationName = label;
        uni.showToast({ title: '已填入当前位置', icon: 'success' });
      } catch (e) {
        const msg = String(e?.errMsg || e?.message || '');
        if (/auth|permission|deny|denied/i.test(msg)) this.locationError = '需要定位权限，请允许 App 使用定位后重试';
        else if (/switch|enable|开启|system|disabled|disable|关闭|未开启/i.test(msg)) this.locationError = '请先在手机下拉菜单或系统设置中打开「位置信息」后重试';
        else if (/request:fail|timeout|network|地址解析/i.test(msg)) this.locationError = '地址解析失败，请检查网络后重试';
        else this.locationError = '定位失败，请手动填写地点';
      } finally {
        this.locating = false;
      }
    },
    removeImage(index) { this.images.splice(index, 1); },
    removeVideo() {
      if (this.video?.resumeKey) clearVideoUploadResume(this.video.resumeKey);
      this.video = null; this.videoResumeHint = false; this.videoUploadPercent = 0;
    },
    async chooseVideo() {
      if (this.uploadingVideo || this.postType !== 'video') return;
      let picked;
      try {
        picked = await new Promise((resolve, reject) => uni.chooseVideo({ sourceType: ['album', 'camera'], compressed: true, maxDuration: 7200, success: resolve, fail: reject }));
      } catch (_) { return; }
      const path = picked.tempFilePath || picked.tempFile?.path;
      if (!path) return;
      const selection = {
        path, file: picked.tempFile || picked.rawFile,
        name: picked.name || ('video-' + Date.now() + '.mp4'),
        type: picked.mimeType || picked.type || '',
        size: Number(picked.size || 0), duration: Number(picked.duration || 0)
      };
      this.uploadingVideo = true; this.videoUploadPercent = 0; this.error = '';
      try {
        const media = await uploadVideo(selection, 'MOMENT_VIDEO', percent => { this.videoUploadPercent = percent; });
        this.video = media; this.videoResumeHint = false;
      } catch (e) {
        this.videoResumeHint = true;
        this.error = friendlyErrorMessage(e, '视频上传没有成功，请重新选择同一个视频继续');
      } finally { this.uploadingVideo = false; }
    },
    async chooseImages() {
      if (this.postType !== 'image' || this.uploadingImages || this.images.length >= 9) return;
      let picked;
      try {
        picked = await new Promise((resolve, reject) => uni.chooseImage({
          count: 9 - this.images.length, sizeType: ['compressed'], sourceType: ['album', 'camera'], success: resolve, fail: reject
        }));
      } catch (e) { return; }
      const paths = picked.tempFilePaths || [];
      const files = picked.tempFiles || [];
      this.uploadingImages = true; this.error = '';
      try {
        for (let i = 0; i < paths.length && this.images.length < 9; i += 1) {
          const file = files[i] || {};
          try {
            const media = await uploadImage({ path: paths[i], name: file.name, type: file.type, size: file.size, file: file.file || file.rawFile || file }, 'MOMENT_IMAGE');
            this.images.push({ mediaId: media.mediaId, url: media.url, widthPx: media.widthPx, heightPx: media.heightPx });
          } catch (e) {
            this.error = friendlyErrorMessage(e, '图片上传没有成功，请重试');
            break;
          }
        }
      } finally { this.uploadingImages = false; }
    },
    async submit() {
      if (this.saving || this.uploadingImages || this.uploadingVideo || !this.isValidType) return;
      const type = this.postType;
      const text = this.content.trim();
      if (type === 'image' && !this.images.length) { this.error = '请至少添加 1 张图片'; return; }
      if (type === 'article' && !this.title.trim()) { this.error = '请填写文章标题'; return; }
        if (type === 'article' && !text) { this.error = '请填写文章内容'; return; }
        if (type === 'video' && !this.video) { this.error = '请先选择一个视频'; return; }
        if (text.length > this.contentLimit) { this.error = type === 'article' ? '文章正文不能超过 5000 字' : '正文不能超过 1000 个字'; return; }
        this.saving = true; this.error = '';
      try {
        const res = await api.moments.publishMoment({
          clientMomentId: this.clientId,
          content: text || null,
          title: type === 'article' ? this.title.trim() : null,
          imageMediaIds: type === 'image' ? this.images.map(image => image.mediaId) : [],
          videoMediaId: type === 'video' ? (this.video?.mediaId || null) : null,
          locationName: this.locationName || null,
          visibility: 'PUBLIC'
        });
        const successTitle = type === 'image' ? '图片已发布' : type === 'article' ? '文章已发布' : '视频已发布';
        uni.showToast({ title: successTitle, icon: 'success' });
        if (type === 'video' && this.video?.resumeKey) clearVideoUploadResume(this.video.resumeKey);
        this.clientId = newClientId();
        setTimeout(() => { uni.redirectTo({ url: '/pages/moment-detail/moment-detail?id=' + encodeURIComponent(res.momentId) }); }, 350);
      } catch (e) {
        if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
        this.error = friendlyErrorMessage(e, '发布没有成功，请稍后再试');
      } finally { this.saving = false; }
    }
  }
};
</script>

<style>
.pub-images { display: flex; flex-wrap: wrap; gap: 16rpx; margin-bottom: 16rpx; }
.pub-image-item { position: relative; width: 196rpx; height: 196rpx; border-radius: 24rpx; overflow: visible; }
.pub-image { width: 196rpx; height: 196rpx; border-radius: 24rpx; background: #bfd9c8; }
.pub-image-remove { position: absolute; right: -12rpx; top: -12rpx; width: 44rpx; height: 44rpx; line-height: 40rpx; border-radius: 50%; background: #173d35; color: #fffdf7; text-align: center; font-size: 30rpx; }
.pub-image-add { width: 196rpx; height: 196rpx; border-radius: 24rpx; border: 1px dashed rgba(23,61,53,.28); background: rgba(255,253,247,.6); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8rpx; color: #6e8079; }
.pub-image-add[disabled] { opacity: .55; }
.pub-video-area { margin-bottom: 24rpx; }
.pub-video-preview { position: relative; }
.pub-video { width: 100%; height: 440rpx; border-radius: 24rpx; background: #173d35; }
.pub-video-remove { position: absolute; right: 12rpx; top: 12rpx; width: 54rpx; height: 54rpx; line-height: 48rpx; border-radius: 50%; background: rgba(8,28,23,.75); color: #fffdf7; text-align: center; font-size: 34rpx; }
.pub-video-add { width: 100%; height: 104rpx; border-radius: 24rpx; border: 1px dashed rgba(23,61,53,.28); background: rgba(255,253,247,.6); color: #17352f; font-size: 27rpx; display: flex; align-items: center; justify-content: center; }
.pub-video-add[disabled] { opacity: .55; }
.pub-video-progress { height: 8rpx; border-radius: 999rpx; overflow: hidden; background: rgba(23,61,53,.1); margin-top: 10rpx; }
.pub-video-progress view { height: 100%; background: #f0664d; border-radius: inherit; }
.article-area { min-height: 520rpx !important; }
.article-title-input { font-size: 34rpx; font-weight: 600; margin-bottom: 12rpx; }
.location-row { display: flex; align-items: center; gap: 12rpx; }
.location-row .input { flex: 1; min-width: 0; }
.location-btn { flex: none; white-space: nowrap; }
</style>

<template>
  <view class="screen">
    <view class="topbar">
      <button class="back-btn" @tap="back">‹</button>
      <text class="top-title">完善资料</text>
      <view style="width:68rpx"></view>
    </view>
    <view class="page">
      <text class="eyebrow">FIRST HELLO</text>
      <view class="title" style="font-size:58rpx">先让同频的人，<br>认识你。</view>
      <view class="small muted" style="margin:12rpx 0 28rpx">完善头像、昵称、性别、年龄和国家，再选 2–5 个兴趣。</view>
      <view v-if="error" class="form-error">{{ error }}</view>
      <view v-if="loading" class="loading">正在准备你的资料…</view>
      <template v-else>
        <view class="onboard-avatar-row">
          <image v-if="avatarUrl" class="onboard-avatar" :src="avatarUrl" mode="aspectFill" />
          <view v-else class="onboard-avatar avatar-text">{{ (nickname || '你').slice(0, 1) }}</view>
          <view class="grow">
            <view class="field-label">头像（必填）</view>
            <view class="tiny muted" style="margin:6rpx 0 14rpx">选一张能代表你的照片，不超过 2MB。</view>
            <button class="btn btn-ghost btn-sm" :disabled="uploadingAvatar" @tap="chooseAvatar">{{ uploadingAvatar ? '上传中…' : (avatarUrl ? '更换头像' : '上传头像') }}</button>
          </view>
        </view>

        <view class="field">
          <text class="field-label">昵称（2–16 个字符）</text>
          <input class="input" v-model.trim="nickname" maxlength="16" placeholder="想让别人怎么称呼你？" />
        </view>
        <view class="field">
          <text class="field-label">性别</text>
          <view class="gender-row">
            <view class="gender-choice" :class="{ active: gender === 'FEMALE' }" @tap="gender = 'FEMALE'">女</view>
            <view class="gender-choice" :class="{ active: gender === 'MALE' }" @tap="gender = 'MALE'">男</view>
          </view>
        </view>
        <view class="field">
          <text class="field-label">年龄</text>
          <input class="input" v-model="age" type="number" maxlength="2" placeholder="18–60" />
        </view>
        <view class="field">
          <text class="field-label">国家 / 地区</text>
          <picker mode="selector" :range="countryNames" :value="countryIndex" @change="onCountryChange">
            <view class="input picker-input">{{ countryNames[countryIndex] || '请选择国家 / 地区' }} <text class="muted">⌄</text></view>
          </picker>
        </view>

        <view class="section-title" style="margin-top:34rpx">你的兴趣 <text class="small muted" style="font-family:inherit;font-weight:400;margin-left:10rpx">选 2–5 个</text></view>
        <view class="tags" style="margin:16rpx 0 10rpx">
          <view v-for="tag in interestTags" :key="tag.tagId" class="tag interest-choice" :class="{ active: selectedTagIds.includes(String(tag.tagId)) }" @tap="toggleInterest(String(tag.tagId))">{{ tag.displayName }}</view>
        </view>
        <view class="tiny muted">已选 {{ selectedTagIds.length }} / 5</view>
        <view class="field" style="margin-top:28rpx">
          <text class="field-label">简介（可选，最多 80 字）</text>
          <textarea class="input-area" v-model="bio" maxlength="80" placeholder="用一句话介绍自己…" :show-confirm-bar="false"></textarea>
        </view>
        <button class="btn btn-primary btn-block" :disabled="saving" @tap="submit">{{ saving ? '正在完成…' : '完成资料，开始认识同频的人' }}</button>
        <view class="safe-bottom"></view>
      </template>
    </view>
  </view>
</template>

<script>
import { api } from '../../api/index.js';
import { store } from '../../store/index.js';
import { friendlyErrorMessage } from '../../utils/errors.js';
import { uploadImage } from '../../api/upload.js';

export default {
  data() {
    return {
      loading: true, saving: false, uploadingAvatar: false, error: '',
      avatarUrl: '', avatarMediaId: '', nickname: '', gender: '', age: '',
      countryIndex: 0, countries: [], interestTags: [], selectedTagIds: [], bio: ''
    };
  },
  computed: {
    countryNames() { return (this.countries || []).map(c => c.displayName); },
    countryId() { return this.countries?.[this.countryIndex]?.countryId || ''; }
  },
  onLoad() { this.load(); },
  methods: {
    back() { uni.navigateBack(); },
    async load() {
      this.loading = true; this.error = '';
      try {
        const [profile, countries, tags] = await Promise.all([
          api.profile.getMyProfile(), this.loadAllCountries(), this.loadAllTags()
        ]);
        if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
        this.countries = countries; this.interestTags = tags;
        this.avatarUrl = profile.avatarUrl || '';
        this.nickname = profile.nickname || '';
        this.gender = profile.gender || '';
        this.age = profile.age ? String(profile.age) : '';
        const ci = countries.findIndex(c => String(c.countryId) === String(profile.countryId));
        this.countryIndex = ci >= 0 ? ci : 0;
        this.selectedTagIds = (profile.interestTags || []).map(t => String(t.tagId)).slice(0, 5);
        this.bio = profile.bio || '';
        if (profile.onboardingCompleted) uni.reLaunch({ url: '/pages/discover/discover' });
      } catch (e) {
        this.error = friendlyErrorMessage(e, '资料加载没有成功，请稍后再试');
      } finally { this.loading = false; }
    },
    async loadAllCountries() {
      const all = []; let pageNo = 1;
      while (pageNo <= 10) {
        const page = await api.dictionary.listCountries({ pageNo, pageSize: 50 });
        all.push(...(page.items || []));
        if (!page.hasMore) break;
        pageNo += 1;
      }
      return all;
    },
    async loadAllTags() {
      const all = []; let pageNo = 1;
      while (pageNo <= 10) {
        const page = await api.dictionary.listInterestTags({ pageNo, pageSize: 50 });
        all.push(...(page.items || []));
        if (!page.hasMore) break;
        pageNo += 1;
      }
      return all;
    },
    onCountryChange(event) { this.countryIndex = Number(event.detail.value) || 0; },
    toggleInterest(tagId) {
      const index = this.selectedTagIds.indexOf(tagId);
      if (index >= 0) { this.selectedTagIds.splice(index, 1); return; }
      if (this.selectedTagIds.length >= 5) { uni.showToast({ title: '最多选 5 个兴趣', icon: 'none' }); return; }
      this.selectedTagIds.push(tagId);
    },
    async chooseAvatar() {
      if (this.uploadingAvatar) return;
      try {
        const picked = await new Promise((resolve, reject) => uni.chooseImage({
          count: 1, sizeType: ['compressed'], sourceType: ['album', 'camera'], success: resolve, fail: reject
        }));
        const file = picked.tempFiles?.[0] || {};
        const path = picked.tempFilePaths?.[0] || file.path;
        if (!path) return;
        if (Number(file.size || 0) > 2 * 1024 * 1024) { this.error = '头像不能超过 2MB'; return; }
        this.uploadingAvatar = true; this.error = '';
        const media = await uploadImage({ path, name: file.name, type: file.type, size: file.size, file: file.file || file.rawFile || file }, 'AVATAR');
        this.avatarMediaId = media.mediaId;
        this.avatarUrl = media.url;
      } catch (e) {
        if (String(e?.errMsg || '').includes('cancel')) return;
        this.error = friendlyErrorMessage(e, '头像上传没有成功，请重试');
      } finally { this.uploadingAvatar = false; }
    },
    validate() {
      if (!this.avatarMediaId) return '请上传头像';
      if (this.nickname.length < 2 || this.nickname.length > 16) return '昵称需为 2–16 个字符';
      if (!this.gender) return '请选择性别';
      const age = Number(this.age);
      if (!Number.isInteger(age) || age < 18 || age > 60) return '年龄需在 18–60 之间';
      if (!this.countryId) return '请选择国家 / 地区';
      if (this.selectedTagIds.length < 2 || this.selectedTagIds.length > 5) return '请选择 2–5 个兴趣';
      if (this.bio.length > 80) return '简介不能超过 80 个字';
      return '';
    },
    async submit() {
      if (this.saving) return;
      this.error = this.validate();
      if (this.error) return;
      this.saving = true;
      try {
        await api.profile.updateBasicProfile({
          avatarMediaId: this.avatarMediaId, nickname: this.nickname.trim(),
          gender: this.gender, age: Number(this.age), countryId: this.countryId
        });
        await api.profile.updateInterests({ interestTagIds: this.selectedTagIds, bio: this.bio.trim() || null });
        await api.profile.completeOnboarding({});
        if (store.user) store.user = { ...store.user, onboardingCompleted: true };
        uni.showToast({ title: '资料完成，开始遇见同频的人', icon: 'none' });
        setTimeout(() => uni.reLaunch({ url: '/pages/discover/discover' }), 350);
      } catch (e) {
        this.error = friendlyErrorMessage(e, '资料没有保存成功，请稍后再试');
      } finally { this.saving = false; }
    }
  }
};
</script>

<style>
.onboard-avatar-row { display: flex; align-items: center; gap: 24rpx; margin-bottom: 32rpx; }
.onboard-avatar { width: 150rpx; height: 150rpx; border-radius: 50%; background: #bfd9c8; flex: none; }
.gender-row { display: flex; gap: 16rpx; }
.gender-choice { flex: 1; text-align: center; padding: 20rpx 0; border: 1px solid rgba(23,61,53,.14); border-radius: 24rpx; background: #fffdf7; font-size: 27rpx; }
.gender-choice.active { background: #173d35; color: #fffdf7; border-color: #173d35; }
.picker-input { display: flex; align-items: center; justify-content: space-between; line-height: 92rpx; }
.interest-choice { font-size: 25rpx; padding: 12rpx 22rpx; }
.interest-choice.active { background: #173d35; border-color: #173d35; color: #fffdf7; }
</style>

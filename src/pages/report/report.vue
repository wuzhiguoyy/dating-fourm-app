<template>
  <view class="screen">
    <view class="topbar">
      <button class="back-btn" @tap="back">‹</button>
      <text class="top-title">举报</text>
      <view style="width:68rpx"></view>
    </view>
    <view class="page">
      <text class="eyebrow">KEEP IT KIND</text>
      <view class="title" style="font-size:54rpx">告诉我们发生了什么</view>
      <view class="small muted" style="margin:12rpx 0 26rpx">{{ targetLabel }} · 请选择最接近的原因。</view>
      <view v-for="reason in reasons" :key="reason.code" class="reason-row" :class="{ active: reasonCode === reason.code }" @tap="reasonCode = reason.code">
        <text>{{ reason.label }}</text><text v-if="reasonCode === reason.code">✓</text>
      </view>
      <view class="field" style="margin-top:26rpx">
        <text class="field-label">补充说明（可选，最多 200 字）</text>
        <textarea class="input-area" v-model="description" maxlength="200" placeholder="请描述具体情况，帮助我们更快处理…" :show-confirm-bar="false"></textarea>
      </view>
      <view v-if="error" class="form-error">{{ error }}</view>
      <button class="btn btn-primary btn-block" :disabled="saving || !reasonCode" @tap="submit">{{ saving ? '正在提交…' : '提交举报' }}</button>
      <view class="notice">我们会认真查看每一条举报，并保护你的隐私。</view>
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
    return {
      targetType: 'USER', targetId: '', reasonCode: '', description: '', saving: false, error: '',
      reasons: [
        { code: 'HARASSMENT', label: '骚扰、辱骂或不友善' },
        { code: 'SEXUAL', label: '色情低俗内容' },
        { code: 'FRAUD', label: '诈骗或诱导' },
        { code: 'IMPERSONATION', label: '冒充他人' },
        { code: 'OTHER', label: '其他问题' }
      ]
    };
  },
  computed: {
    targetLabel() { return { USER: '举报用户', MOMENT: '举报动态', COMMENT: '举报评论' }[this.targetType] || '举报内容'; }
  },
  onLoad(options) { this.targetType = options?.type || 'USER'; this.targetId = String(options?.id || ''); },
  methods: {
    back() { uni.navigateBack(); },
    async submit() {
      if (this.saving || !this.reasonCode) return;
      if (!this.targetId) { this.error = '没有找到举报对象'; return; }
      this.saving = true; this.error = '';
      try {
        await api.reports.submitReport({
          targetType: this.targetType, targetId: this.targetId,
          reasonCode: this.reasonCode, description: this.description.trim() || null, chatEvidence: []
        });
        uni.showToast({ title: '已收到举报，感谢你告诉我们', icon: 'none' });
        setTimeout(() => uni.navigateBack(), 500);
      } catch (e) { this.error = friendlyErrorMessage(e, '举报没有提交成功，请稍后再试'); }
      finally { this.saving = false; }
    }
  }
};
</script>

<style>
.reason-row { display: flex; justify-content: space-between; align-items: center; padding: 24rpx 26rpx; margin-bottom: 12rpx; border: 1px solid rgba(23,61,53,.14); border-radius: 24rpx; background: #fffdf7; font-size: 27rpx; }
.reason-row.active { border-color: #173d35; background: rgba(191,217,208,.35); font-weight: 600; }
</style>

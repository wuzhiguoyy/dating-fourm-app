<template>
  <view v-if="visible" class="search-picker-mask" @tap="close">
    <view class="search-picker-panel" @tap.stop>
      <view class="sp-head">
        <text class="sp-title">{{ title }}</text>
        <view class="sp-close" @tap="close">×</view>
      </view>
      <input class="sp-input" :value="keyword" :placeholder="placeholder" confirm-type="search" @input="onInput" />
      <scroll-view scroll-y class="sp-list" @scrolltolower="onScrollLower">
        <view v-for="opt in options" :key="String(opt.value)" class="sp-option" :class="{active: isSelected(opt)}" @tap="choose(opt)">
          <text class="sp-option-label">{{ opt.label }}</text>
          <text v-if="isSelected(opt)" class="sp-check">✓</text>
        </view>
        <view v-if="loading" class="sp-tip">搜索中…</view>
        <view v-else-if="!options.length" class="sp-tip">没有找到匹配项</view>
        <view v-if="hasMore && !loading" class="sp-more" @tap="$emit('load-more')">加载更多</view>
      </scroll-view>
    </view>
  </view>
</template>
<script>
export default {
  name: 'SearchPicker',
  props: {
    visible: { type: Boolean, default: false },
    title: { type: String, default: '请选择' },
    placeholder: { type: String, default: '输入关键词搜索' },
    keyword: { type: String, default: '' },
    options: { type: Array, default: () => [] },
    modelValue: { type: [String, Number, null], default: '' },
    loading: { type: Boolean, default: false },
    hasMore: { type: Boolean, default: false }
  },
  emits: ['close', 'search', 'select', 'load-more'],
  methods: {
    close() { this.$emit('close'); },
    onInput(event) { this.$emit('search', event.detail.value || ''); },
    isSelected(opt) { return String(opt.value) === String(this.modelValue); },
    choose(opt) { this.$emit('select', opt); },
    onScrollLower() { if (this.hasMore && !this.loading) this.$emit('load-more'); }
  }
};
</script>
<style scoped>
.search-picker-mask { position: fixed; left: 0; right: 0; top: 0; bottom: 0; z-index: 999; display: flex; align-items: flex-end; background: rgba(8, 28, 23, .45); }
.search-picker-panel { width: 100%; max-height: 78vh; box-sizing: border-box; padding: 28rpx 28rpx calc(24rpx + env(safe-area-inset-bottom)); border-radius: 32rpx 32rpx 0 0; background: #fffdf7; }
.sp-head { display: flex; align-items: center; justify-content: space-between; }
.sp-title { color: #17352f; font-size: 32rpx; font-weight: 700; }
.sp-close { width: 56rpx; height: 56rpx; line-height: 52rpx; border-radius: 50%; background: rgba(23, 61, 53, .08); color: #405c53; text-align: center; font-size: 38rpx; }
.sp-input { box-sizing: border-box; width: 100%; height: 84rpx; margin: 20rpx 0 12rpx; padding: 0 24rpx; border: 1px solid rgba(23, 61, 53, .14); border-radius: 20rpx; background: #fff; color: #17352f; font-size: 28rpx; }
.sp-list { height: 56vh; }
.sp-option { display: flex; align-items: center; justify-content: space-between; min-height: 78rpx; padding: 12rpx 16rpx; border-bottom: 1px solid rgba(23, 61, 53, .07); color: #405c53; font-size: 28rpx; }
.sp-option.active { color: #173d35; font-weight: 700; }
.sp-option-label { flex: 1; }
.sp-check { flex: none; margin-left: 16rpx; }
.sp-tip { padding: 40rpx 16rpx; color: #8d9a92; text-align: center; font-size: 25rpx; }
.sp-more { padding: 26rpx 0; color: #173d35; text-align: center; font-size: 25rpx; }
</style>

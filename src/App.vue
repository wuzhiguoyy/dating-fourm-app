<script>
import { watch } from 'vue';
import { store } from './store/index.js';
import { bootstrapSession } from './store/session.js';
import { signal } from './realtime/signal.js';
import './realtime/call.js';

export default {
  onLaunch() {
    bootstrapSession().catch(() => {});
    if (typeof uni.onTabBarMidButtonTap === 'function') {
      uni.onTabBarMidButtonTap(() => {
        if (!store.token) { uni.reLaunch({ url: '/pages/welcome/welcome' }); return; }
        uni.navigateTo({ url: '/pages/publish-type/publish-type' });
      });
    }
    watch(() => store.token, token => {
      if (token) signal.connect();
      else signal.disconnect();
    }, { immediate: true });
  }
};
</script>

<style>
@import './styles/app.css';
</style>

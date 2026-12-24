import { createSSRApp } from 'vue';
import App from './App.vue';
import { i18n, syncTabBar } from './i18n/index.js';

const TAB_ROUTES = new Set(['pages/discover/discover', 'pages/moments/moments', 'pages/messages/messages', 'pages/me/me']);

export function createApp() {
  const app = createSSRApp(App);
  app.use(i18n);
  app.mixin({
    onShow() {
      try {
        const pages = getCurrentPages();
        const route = pages[pages.length - 1]?.route;
        if (TAB_ROUTES.has(route)) syncTabBar();
      } catch (_) {}
    }
  });
  return { app };
}

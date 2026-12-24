# GitHub publishing and discovery checklist

This document is the English-first launch metadata for the `dating-fourm-app` GitHub repository. GitHub repository search uses the About description, topics, README and star activity; the settings below complement the on-page SEO already built into the app.

## About

**Description**

```text
soulmdo — open-source social & dating app built with uni-app + Vue 3. One codebase ships Android, H5 and WeChat Mini Program builds with interest discovery, moments, private chat, publishing and WebRTC voice calls. MIT licensed.
```

**Website**

```text
https://m.soulmdo.com/
```

**Topics**

```text
soulmdo, dating-app, open-source-dating-app, social-network, open-source-social-network, uni-app, vue3, chat-app, instant-messaging, webrtc, voice-chat, android-app, wechat-miniprogram, cross-platform, h5, seo, mit-license, friend-finder, interest-based-dating
```

Also upload `src/static/seo-og.png` as the repository Social preview image.

## Submit

From the repository root on `main`:

```powershell
git status
git add .
git commit -m "feat: English-first SEO and GitHub open-source docs"
git push -u origin main
```

Do not add `node_modules/`, `dist/`, `unpackage/`, keystores, `release/` archives or `.env` files. They are excluded by `.gitignore` and must remain local.

## Already prepared in the repository

- English `README.md` as the primary README; `README.zh-CN.md` as the Chinese version
- English-first `index.html` metadata, Open Graph, Twitter Card and JSON-LD
- English page titles across the H5 routes
- English locale manifest and social share cover
- GitHub `repository`, `homepage`, `bugs` and keywords in `package.json`
- MIT `LICENSE`

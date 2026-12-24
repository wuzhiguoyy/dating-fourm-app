# soulmdo · App / H5 / Mini Program

**A uni-app codebase for the soulmdo social and dating product — one source for App, H5 and WeChat Mini Program.**

[H5 experience](https://m.soulmdo.com/) · [Gitee repository](https://gitee.com/wuzhiguo/dating-fourm-app) · [PC repository](https://gitee.com/wuzhiguo/dating-fourm-vue-pc) · [中文 README](README.md)

![soulmdo · social and dating app](src/static/seo-og.png)

> ## Want to build a social or dating app? Contact me on WeChat: `wxgsdc`
>
> Custom social / dating software, App / H5 / Mini Program development, deployment consulting and open-source collaboration. Please mention **soulmdo** when adding me.

This is not an empty starter template. It is the production mobile source behind soulmdo: **uni-app + Vue 3** with shared pages, state and API code for **App, H5 and WeChat Mini Program**. It covers registration and login, interest-based discovery, a moments feed, private chat, publishing, voice calls, notifications and account security.

## Preview

Rendered from this repository's `build:h5` output:

| H5 welcome | H5 login |
| :---: | :---: |
| ![soulmdo welcome](docs/screenshots/app-welcome.png) | ![soulmdo login](docs/screenshots/app-login.png) |

## Features

- **Accounts**: email verification code, password login, registration, password reset and Android native Google sign-in.
- **Onboarding**: avatar upload, nickname, gender, age, country / region, city and interests.
- **Discovery**: discovery hall, daily topics, registered-user count, interest-based recommendations and online-first results.
- **Moments**: recommended / latest / local feeds, text, photos and videos, likes, comments, favorites and sharing.
- **Publishing**: photo, article and video posts; up to 9 photos; resumable multipart video upload.
- **Private chat**: recent threads, unread counts, presence, image messages, recall, retry and local IndexedDB history.
- **Voice calls**: one-to-one WebRTC signaling and call states on App/H5.
- **Notifications, account security, privacy, blocklist, reports and appeals**.
- **i18n**: Simplified Chinese, Traditional Chinese and English.

### Targets

| Target | Command / entry | Notes |
| --- | --- | --- |
| **Android App** | `npm run build:app` / HBuilderX | Primary mobile target; native Google sign-in is Android-only and needs a custom debug base or cloud build |
| **H5** | `npm run build:h5` | Output in `dist/build/h5`; mobile UI and full SEO metadata |
| **WeChat Mini Program** | `npm run build:mp-weixin` | Core social, discovery, moments and messages; voice entry is hidden because the current calling stack is WebRTC-based |
| **iOS** | HBuilderX | Base project is configured; signing and device authorization must be verified by the integrator; the native Google plugin is Android-only |

## Architecture

- **uni-app (Vue 3.4.21 + Vite 5.2.8)**: one Vue source with conditional platform compilation
- **vue-i18n 9**: Simplified Chinese / Traditional Chinese / English
- **Request encryption**: RSA-OAEP-256 + AES-256-GCM
- **Local chat**: IndexedDB, isolated per account
- **Realtime**: WebSocket signaling and WebRTC voice calls
- **Uploads**: presigned MinIO PUT; 5 MiB chunks, concurrency and resumable video upload
- **Android Google sign-in**: Credential Manager UTS plugin; Google ID Token is verified by the backend

```text
src/pages/                  20 pages: welcome, login, discover, moments, chat, me, publish, call...
src/api/                    HTTP, RSA/AES encryption and upload
src/store/                  session state and IndexedDB chat
src/realtime/               signaling and WebRTC calls
src/locale/                 zh-Hans / zh-Hant / en
src/static/                 icons, social cover, H5 SEO icons
src/uni_modules/soulmdo-google-auth  Android native Google login plugin (MIT)
src/manifest.json           app identity, permissions, H5 title
src/pages.json              routes and tab bar
docs/screenshots/           README previews
public/                     robots.txt, sitemap.xml, site.webmanifest
index.html                  H5 SEO entry: Open Graph, JSON-LD, canonical
vite.config.js              H5 upload proxy and SEO file output
```

## SEO included

- Branded title on every H5 page
- Description, keywords, canonical URL, Open Graph and Twitter Card
- JSON-LD for `WebSite`, `Organization` and `SoftwareApplication`
- `robots.txt`, `sitemap.xml` and `site.webmanifest`
- 192 / 512 icons and a 1200×630 social cover
- `build:h5` emits the SEO files at the site root

## Run locally

Requirements: **Node.js 18+**. HBuilderX is recommended for native App debugging.

```powershell
git clone https://gitee.com/wuzhiguo/dating-fourm-app.git
cd dating-fourm-app
npm install
npm run dev:h5       # default http://127.0.0.1:5175
```

```powershell
npm run build:h5
npm run build:app
npm run build:mp-weixin
```

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE` | absolute H5 API base; H5 uses same-origin `/api` when unset; App / Mini Program default to `https://m.soulmdo.com` |
| `API_PROXY_TARGET` | H5 dev API proxy, default `http://127.0.0.1:8383` |
| `WS_PROXY_TARGET` | H5 dev WebSocket proxy, default `ws://127.0.0.1:8384` |
| `MINIO_ENDPOINT` | allowed MinIO host for the local H5 upload proxy |

Production H5 hosting needs same-origin reverse proxies for `/api`, `/upload` and `/ws`. Production keys, signing keystores, releases, build output and user data are not committed.

## Google sign-in plugin

`src/uni_modules/soulmdo-google-auth` is a UTS Android Credential Manager plugin. It returns a Google ID Token for backend verification, includes no Client Secret and does not persist credentials on the client. Native sign-in requires a custom debug base or cloud build, plus your own Android package name, signing SHA-1 and Google OAuth Web Client ID.

The plugin's former paid-license plan is archived and no longer applies: it is released under the repository's **MIT License**. See the [plugin README](src/uni_modules/soulmdo-google-auth/readme.md).

## Contributing

Fork the repository, create a `feat/xxx` or `fix/xxx` branch, run `npm run build:h5` and test native features on a real device or custom base when applicable, then open a pull request. Issues with platform, reproduction steps, device and screenshots are welcome.

## License

The whole project, including `soulmdo-google-auth`, is released under the **MIT License** — see [LICENSE](LICENSE).

Looking to build a social or dating app? Contact WeChat **wxgsdc**.

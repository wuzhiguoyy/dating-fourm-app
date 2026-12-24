<div align="center">

# soulmdo — Open-Source Social & Dating App

**Find your wavelength.** An open-source, interest-based social network and dating app built with **uni-app + Vue 3**. One codebase ships **Android, H5 and WeChat Mini Program** — with discovery, moments, private chat, media publishing and WebRTC voice calls.

[Live H5 app](https://m.soulmdo.com/) · [Official website](https://soulmdo.com/) · [中文 README](README.zh-CN.md) · [GitHub repository](https://github.com/wuzhiguoyy/dating-fourm-app)

![uni-app](https://img.shields.io/badge/uni--app-Vue%203-2b9939?style=flat-square)
![Vue](https://img.shields.io/badge/Vue-3.4.21-42b883?style=flat-square&logo=vue.js&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-4c6b60?style=flat-square)

</div>

![soulmdo — open-source social and dating app](src/static/seo-og.png)

---

## Open-source social & dating app

**English is the primary documentation and H5 search metadata language.** The app interface supports **English, Simplified Chinese and Traditional Chinese**, follows the device language, and falls back to English.

This is not an empty starter template. It is the production mobile source behind soulmdo, covering sign-up and login, onboarding, interest-based discovery, moments, private messaging, publishing, notifications, privacy controls and account security. Search terms this project is built for include **open-source dating app, open-source social network, interest-based dating app, Vue 3 social app, uni-app chat app and cross-platform WeChat Mini Program source code**.

### Build with us

> **Want a custom social, dating or messaging app? Contact WeChat: `wxgsdc`**
>
> Custom social / dating software, App / H5 / Mini Program development, deployment consulting and open-source collaboration. Please mention **soulmdo** when adding me.

## Preview

Rendered from this repository's `build:h5` output in English:

| H5 welcome | H5 login |
| :---: | :---: |
| ![soulmdo welcome screen in English](docs/screenshots/app-welcome-en.png) | ![soulmdo login screen in English](docs/screenshots/app-login-en.png) |

## Features

- **Accounts**: email verification code, password login, registration, password reset and Android native Google sign-in.
- **Onboarding**: avatar upload, nickname, gender, age, country / region, city and interests.
- **Discovery**: discovery hall, daily topics, registered-user count, interest-based recommendations and online-first results.
- **Moments**: recommended / latest / local feeds, text, photos and videos, likes, comments, favorites and sharing.
- **Publishing**: photo, article and video posts; up to 9 photos; resumable multipart video upload.
- **Private chat**: recent threads, unread counts, presence, image messages, recall, retry and local IndexedDB history.
- **Voice calls**: one-to-one WebRTC signaling and call states on App/H5.
- **Notifications, account security, privacy, blocklist, reports and appeals**.
- **i18n**: English, Simplified Chinese and Traditional Chinese.

### Targets

| Target | Command / entry | Notes |
| --- | --- | --- |
| **Android App** | `npm run build:app` / HBuilderX | Primary mobile target; native Google sign-in is Android-only and needs a custom debug base or cloud build |
| **H5** | `npm run build:h5` | Output in `dist/build/h5`; English-first indexing metadata and mobile UI |
| **WeChat Mini Program** | `npm run build:mp-weixin` | Core social, discovery, moments and messages; voice entry is hidden because the current calling stack is WebRTC-based |
| **iOS** | HBuilderX | Base project is configured; signing and device authorization must be verified by the integrator; the native Google plugin is Android-only |

## Architecture

- **uni-app (Vue 3.4.21 + Vite 5.2.8)**: one Vue source with conditional platform compilation
- **vue-i18n 9**: English / Simplified Chinese / Traditional Chinese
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
src/locale/                 en / zh-Hans / zh-Hant
src/static/                 icons, English social cover, H5 SEO icons
src/uni_modules/soulmdo-google-auth  Android native Google login plugin (MIT)
src/manifest.json           app identity, permissions, English H5 title
src/pages.json              routes, English page titles and tab bar
docs/screenshots/           README previews
public/                     robots.txt, sitemap.xml, site.webmanifest
index.html                  English H5 SEO entry: Open Graph, JSON-LD, canonical
vite.config.js              H5 upload proxy and SEO file output
```

## SEO built in

- **English-first H5 metadata**: `<html lang="en">`, English title, description and keywords
- Branded English title on every H5 page
- Canonical URL, Open Graph, Twitter Card and a 1200×630 English share cover
- JSON-LD for `WebSite`, `Organization` and `SoftwareApplication`, including license and `codeRepository`
- `robots.txt`, `sitemap.xml` and English `site.webmanifest`
- 192 / 512 icons and locally hosted SEO assets
- `build:h5` emits the SEO files at the site root

For GitHub discovery, set the repository description and topics from [GitHub publishing metadata](docs/github-publishing.md).

## Run locally

Requirements: **Node.js 18+**. HBuilderX is recommended for native App debugging.

```powershell
git clone https://github.com/wuzhiguoyy/dating-fourm-app.git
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
| `VITE_UPLOAD_API_BASE` | optional override; H5 / App now use the Python upload service at `https://oss.soulmdo.com` by default |
| `VITE_UPLOAD_API_TOKEN` | optional override; by default the client fetches the token at runtime from authenticated Java `GET /api/v1/media/python-upload-token` at build time no token is needed |
| `UPLOAD_API_PROXY_TARGET` | local Vite `/upload-api` proxy target, default `http://127.0.0.1:8787` |

Production H5 hosting needs same-origin reverse proxies for `/api`, `/upload` and `/ws`. Production keys, signing keystores, releases, build output and user data are not committed.

## Python upload service switch (H5 / App)

H5 and APP-PLUS now use the Singapore Python upload service at `https://oss.soulmdo.com` by default. After upload completion the client calls Java `POST /api/v1/media/python-uploads/confirm`; Java validates ownership/purpose and bridges it to an existing numeric `media_file` ID, so moments, chat images and avatars continue using the normal numeric-media flow. The WeChat Mini Program is unchanged.

The client calls `POST /api/v1/uploads`, uploads parts with `PUT /api/v1/uploads/{uploadId}/parts/{n}` (3 concurrent workers, resumable via the saved `uploadId` for video), calls `POST .../complete`, then calls Java `POST /api/v1/media/python-uploads/confirm` to get the normal numeric `mediaId` and URL. Java's `MediaUrlResolver` resolves `python_upload_id` rows through Python's status-aware asset URL (PENDING_SYNC temporary URL / COMPLETED MinIO URL); legacy rows still use MinIO presigning. Moment deletion remains Java soft-delete only (moment status DELETED; underlying Python/MinIO files are not physically removed).

For local development set `VITE_UPLOAD_API_BASE=/upload-api`; Vite forwards it to `UPLOAD_API_PROXY_TARGET` (default `http://127.0.0.1:8787`).

Optional build-time token override (not required; the client defaults to fetching it from Java at runtime):

```bash
VITE_UPLOAD_API_TOKEN='<same value as UPLOAD_API_TOKEN>' npm run build:h5
VITE_UPLOAD_API_TOKEN='<same value as UPLOAD_API_TOKEN>' npm run build:app
```

`UPLOAD_PUBLIC_BASE_URL` on the Python service must be the browser-reachable public address, and `UPLOAD_CORS_ORIGINS` must include the H5 origin when calling the absolute `oss.soulmdo.com` URL.

By default the token is fetched at runtime from authenticated Java `GET /api/v1/media/python-upload-token`; no `VITE_UPLOAD_API_TOKEN` build variable is required. The build-time variable is still supported as an override.

## Cloudflare Workers staging

The repository includes an optional staging Worker for testing a Cloudflare edge deployment of the H5 frontend without changing production. `worker/cloudflare.mjs` serves the compiled `dist/build/h5` output through Workers Static Assets and keeps `/api/*`, `/ws` and `/upload` same-origin by forwarding them to a configurable `UPSTREAM_ORIGIN`. Set that variable in the Cloudflare Worker's Variables and Secrets settings; it is not committed. In Cloudflare, the build command is `npm run build:h5` and the deploy command is `npx wrangler deploy`. See [Cloudflare H5 staging](docs/cloudflare-h5-staging.md) for the path table, test checklist and production-switch cautions.

```powershell
npm run test:worker
```

## Google sign-in plugin

`src/uni_modules/soulmdo-google-auth` is a UTS Android Credential Manager plugin. It returns a Google ID Token for backend verification, includes no Client Secret and does not persist credentials on the client. Native sign-in requires a custom debug base or cloud build, plus your own Android package name, signing SHA-1 and Google OAuth Web Client ID.

The plugin is released under the repository's **MIT License**. See the [plugin README](src/uni_modules/soulmdo-google-auth/readme.md).

## Contributing

Fork the repository, create a `feat/xxx` or `fix/xxx` branch, run `npm run build:h5` and test native features on a real device or custom base when applicable, then open a pull request. Issues with platform, reproduction steps, device and screenshots are welcome.

If this open-source social and dating app helps you, a GitHub star helps other developers find it.

## License

The whole project, including `soulmdo-google-auth`, is released under the **MIT License** — see [LICENSE](LICENSE).

Looking to build a social or dating app? Contact WeChat **wxgsdc**.

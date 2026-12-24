<div align="center">

# soulmdo · App / H5 / 小程序

**同频社交与交友聊天应用的 uni-app 工程 · 一套源码构建 App、H5、微信小程序**

[H5 体验](https://m.soulmdo.com/) · [GitHub 仓库](https://github.com/wuzhiguoyy/dating-fourm-app) · [官网](https://soulmdo.com/) · [English README](README.md)

![Vue](https://img.shields.io/badge/Vue-3.4.21-42b883?style=flat-square&logo=vue.js&logoColor=white)
![uni-app](https://img.shields.io/badge/uni--app-App%20%2F%20H5%20%2F%20%E5%B0%8F%E7%A8%8B%E5%BA%8F-2b9939?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-4c6b60?style=flat-square)

</div>

![soulmdo · 同频社交与交友聊天](src/static/seo-og.png)

---

## 开源引流 / 合作

> ### 想要社交、交友软件的联系我：微信 `wxgsdc`
>
> 社交 / 交友软件定制、App / H5 / 小程序开发、部署咨询与开源交流  
> 添加微信请备注 **soulmdo**；也欢迎在 GitHub 提 Issue 或 Pull Request。

这不是一份只有登录页的空模板，而是 **soulmdo 正在使用的移动端生产源码**。它用 **uni-app + Vue 3** 在同一套页面、状态与接口代码上构建 **App、H5、微信小程序**，包含从注册登录、兴趣发现、动态广场、私信、发布到语音通话、通知与账号安全的完整链路。

## 界面预览

下面是用本仓库 `build:h5` 产物实际渲染的移动端界面：

| H5 欢迎页 | H5 登录页 |
| :---: | :---: |
| ![soulmdo 欢迎页](docs/screenshots/app-welcome.png) | ![soulmdo 登录页](docs/screenshots/app-login.png) |

<sub>原生 App 与 H5 共用 `src` 业务页面；原生 Android 的 Google 登录由 UTS 插件提供。</sub>

## 功能

- **注册 / 登录**：邮箱验证码、密码登录、注册、找回密码；Android App 支持 Google 原生授权登录。
- **完善资料**：头像上传、昵称、性别、年龄、国家 / 地区、城市与兴趣选择。
- **发现同频**：发现大厅、今日话题、注册人数、同频推荐、在线优先。
- **动态广场**：推荐 / 最新 / 同城，文字、图片、视频动态；点赞、评论、收藏与分享。
- **发布内容**：图片、文章、视频；最多 9 张图片；视频支持大文件分片与断点续传。
- **私信聊天**：最近对话、未读、在线状态、图片消息、撤回、失败重试、本地会话（IndexedDB）。
- **语音通话**：WebRTC 一对一语音信令、拨出 / 来电 / 通话中状态、静音与挂断（App/H5）。
- **通知中心**：私信、点赞、评论和系统通知，未读计数与已读状态。
- **账号安全**：登录设备、受限记录、隐私设置、黑名单、举报与申诉。
- **国际化**：简体中文 / 繁體中文 / English。

### 平台说明

| 目标 | 命令 / 入口 | 说明 |
| --- | --- | --- |
| **Android App** | `npm run build:app` / HBuilderX | 主要移动端目标；Google 原生登录仅 Android，需自定义调试基座或云打包 |
| **H5** | `npm run build:h5` | 产物在 `dist/build/h5`；移动端界面与完整 SEO 元数据 |
| **微信小程序** | `npm run build:mp-weixin` | 核心社交、发现、动态、消息；语音入口不显示（当前语音依赖 WebRTC） |
| **iOS** | HBuilderX | manifest 已配置基础工程；真机签名和实际授权验证由接入者完成，Google 原生登录插件仅 Android |

## 技术架构

- **uni-app（Vue 3.4.21 + Vite 5.2.8）**：一份 Vue 页面源码，多端条件编译
- **vue-i18n 9**：简体中文 / 繁體中文 / English
- **请求加密**：RSA-OAEP-256 + AES-256-GCM，公私钥自动引导与响应解密
- **私信**：IndexedDB 本地会话存储，按账号隔离
- **实时通信**：WebSocket 信令、WebRTC 语音通话
- **上传**：MinIO 预签名 PUT，视频 5MiB 分片、并发与断点续传
- **Android Google 登录**：Credential Manager UTS 原生插件，Google ID Token 交后端验签

```text
dating-fourm-app/
├─ src/
│  ├─ pages/                 20 个页面：欢迎、登录、发现、动态、私信、我、发布、通话等
│  ├─ api/                   HTTP、RSA/AES 加密、上传
│  ├─ store/                 会话状态、IndexedDB 聊天
│  ├─ realtime/              WebSocket 信令、WebRTC 通话
│  ├─ locale/                简中 / 繁中 / English
│  ├─ static/                App 图标、社交分享图、H5 SEO 图标
│  ├─ uni_modules/
│  │  └─ soulmdo-google-auth Android Google 登录原生插件（MIT）
│  ├─ manifest.json          应用名称、包名、权限、H5 标题
│  ├─ pages.json             页面路由、TabBar
│  └─ styles/                产品视觉样式
├─ docs/screenshots/         README 预览图
├─ public/                   robots.txt / sitemap.xml / site.webmanifest
├─ index.html                H5 SEO 入口：Open Graph、JSON-LD、canonical
├─ vite.config.js            H5 上传代理、H5 SEO 文件构建
└─ LICENSE                   MIT
```

## App / H5 / 小程序 SEO

> GitHub 仓库以英文为默认文档和搜索引擎入口；App 界面会在简体中文、繁體中文和 English 之间跟随设备语言，默认回退到 English。

- H5 默认 `lang="en"`，英文 title / description / keywords / Open Graph / Twitter Card
- H5 每个页面有独立英文标题（`soulmdo` 品牌前缀）
- `index.html` 包含 description、keywords、canonical、Open Graph、Twitter Card
- JSON-LD：`WebSite`、`Organization`、`SoftwareApplication`
- `robots.txt`、`sitemap.xml`、`site.webmanifest`
- 192 / 512 图标、1200×630 社交分享封面
- `build:h5` 会自动把根级 SEO 文件复制到产物，并保留 H5 静态文件结构

## 本地运行

环境要求：**Node.js 18+**。推荐使用 HBuilderX 打开本目录进行 App 真机调试。

```powershell
git clone https://github.com/wuzhiguoyy/dating-fourm-app.git
cd dating-fourm-app
npm install
npm run dev:h5       # 本地 H5，默认 http://127.0.0.1:5175
```

构建目标：

```powershell
npm run build:h5
npm run build:app
npm run build:mp-weixin
```

| 变量 | 说明 |
| --- | --- |
| `VITE_API_BASE` | H5 的 API 绝对地址；未设置时 H5 走同源 `/api`，App / 小程序默认 `https://m.soulmdo.com` |
| `API_PROXY_TARGET` | H5 开发代理目标，默认 `http://127.0.0.1:8383` |
| `WS_PROXY_TARGET` | H5 开发 WebSocket 代理，默认 `ws://127.0.0.1:8384` |
| `MINIO_ENDPOINT` | H5 开发上传代理允许的 MinIO 主机，例如 `https://minio.soulmdo.com` |

> H5 正式部署需要同源反向代理 `/api`、`/upload`、`/ws`。生产密钥、签名 keystore、`release/`、`dist/`、`unpackage/` 与用户数据均不入库。

## Google 登录原生插件

`src/uni_modules/soulmdo-google-auth` 是 Android Credential Manager 的 UTS 插件源码。它返回 Google ID Token 给业务后端验签，不包含 Client Secret，也不在客户端持久化凭据。使用原生登录需要自定义调试基座或云打包，并配置自己的 Android 包名、签名 SHA-1 与 Google OAuth Web Client ID。

该插件原先的付费授权计划已归档并废止；现在它随 App 仓库整体以 **MIT License** 开源。详见 [插件说明](src/uni_modules/soulmdo-google-auth/readme.md)。

## 参与贡献

1. Fork 本仓库，创建 `feat/xxx` 或 `fix/xxx` 分支。
2. 修改后至少执行 `npm run build:h5`，涉及 App 原生能力时在真机 / 自定义基座验证。
3. 提交代码并创建 Pull Request；Issue 请附复现步骤、平台、设备和截图。

## License

本项目（包括 `soulmdo-google-auth` 插件源码）以 **MIT License** 开源，详见 [LICENSE](LICENSE)。  
想要做社交、交友软件？联系微信 **wxgsdc**。

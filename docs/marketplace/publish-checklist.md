> **历史归档（2026-12-24）：以下是早期付费插件上架计划，已不再适用。App 与 Google 登录插件现已整体以 MIT License 开源，下列价格、授权限制和运营安排均予废止。商业合作联系微信 wxgsdc。**

# HBuilderX 发布与验收清单

> 本次交付完成的是**可构建的代码、市场清单、上架文案与验证证据**。  
> 实际发布需要登录你的 DCloud 账号、完成平台要求的实名/审核步骤并确认购买页；这些凭据操作没有在本次自动执行。

## A. 已经完成（仓库内）

- [x] `src/uni_modules/soulmdo-google-auth` 可直接识别的 `uni_modules` 插件目录。
- [x] `package.json`：合法 JSON，`type: uts`，`uts插件/API插件`类目，五个关键词，未夸大 iOS。
- [x] 普通授权价格 `12.00`，源码授权价格 `49.99`。
- [x] `utssdk/interface.uts` 对外类型与 `signInWithGoogle(options)` 导出。
- [x] `utssdk/app-android/config.json`：`minSdkVersion: 23` 与三个官方依赖。
- [x] Android 原生 Credential Manager 实现、取消/无 GMS/无账号/错误分支、重复点击保护。
- [x] README（接入、FAQ、错误码、兼容性、隐私、许可）、changelog、license。
- [x] HBuilderX 5.39 App 构建通过并生成 Android Kotlin + UTS JS 代理。
- [x] 生成的 Kotlin 用 Kotlin 2.2.0 + 官方 Android AAR/Android classes 类型检查通过。
- [x] H5 构建通过，未出现 Android 原生代理或插件导入泄漏。
- [x] 主工程登录页、注册页已接「使用 Google 继续」：只调用 `api.auth.googleLogin({ idToken })`，取消不报错，不记录 token。
- [x] 三种语言文案补齐，JSON 语法检查通过。

## B. 必须由你完成（平台账号/设备相关）

### 1. 发布凭据

- [ ] 用你的 DCloud 开发者账号登录 HBuilderX 5.39+，确认实名认证等发布条件。
- [ ] 在插件市场确认 `soulmdo-google-auth` 这个 ID 未被占用。若被占用，改插件 ID/目录名，并同步改 `src/utils/googleAuth.js` 的导入路径与文档。
- [ ] 在 `package.json.dcloudext.contact.qq` 填入真实联系方式，或把文档/列表中的联系方式变为你实际能维护的渠道。当前该字段为空。
- [ ] 阅读并确认 [内部销售说明](license-terms.md) 与 DCloud 当时的付费插件协议不冲突；付费插件采用市场标准协议，**按发布页要求不要把 `license.md` 放进插件包根目录**。

### 2. HBuilderX 上传

1. 用 HBuilderX 打开工程根目录 `D:\sort\dating-forum\dating-fourm-app`，等待 `uni_modules` 识别完成。
2. 在 `src/uni_modules/soulmdo-google-auth`（或它的 `package.json`）右键，选择发布/上传到插件市场。
3. 发布页确认：标题、描述、5 个关键词、分类 `UTS 插件 → API 插件`、支持 uni-app Vue 3 Android App、最低 HBuilderX 5.39。
4. 在授权/价格区确认普通版 **12.00 元**、源码版 **49.99 元**，不是 0 元或仅一个版本；若有试用选项按你的运营决定开启。
5. 核对平台兼容表不含 iOS / H5 / 小程序 / uni-app x；隐私声明与权限声明为上文 `listing.md` 内容。
6. 提交发布/审核（UTS 插件通常免人工审核；付费和实际展示以平台界面为准），记录公开商品链接与审核状态。

### 3. 发布前真机与后端验收（不可省略）

- [ ] 创建/核对 Google Cloud Web OAuth Client ID，把实际值配置到主工程的 `src/api/config.js`（当前按需求文档写入的是 soulmdo 的公开 Web Client ID，它不是 Secret）。
- [ ] 在 Google Cloud 为**实际安装包**登记 Android OAuth 客户端：包名 `com.soulmdo.app`（如果还是该项目）、真实签名 SHA-1（debug / release / Play App Signing 分别登记）。
- [ ] 用 HBuilderX 制作包含本插件的自定义调试基座，或云打包 APK，不要用标准基座。
- [ ] 在装有 Google Play 服务、已登录 Google 账号且能访问 Google 的 Android 6.0+ 真机/模拟器上测试：
  - [ ] 正常选择 Google 账号：success 返回非空 `idToken`；`complete` 仅一次；后端 `/api/v1/auth/google` 验签并登录成功。
  - [ ] 取消：`errCode=1008`，不显示错误、不弹二次窗口、loading 复位。
  - [ ] 无账号：`errCode=1007`，提示添加 Google 账号。
  - [ ] 无 GMS / GMS 过旧：`1005` / `1006`，邮箱/密码登录仍可用。
  - [ ] 重复点击：不会产生第二个原生请求；额外调用返回 `1004`。
  - [ ] 错误包名/签名、配置不一致或错误 audience：后端/客户端不会把它当成功登录。
  - [ ] 日志、控制台、埋点、本地存储无 idToken、Authorization、Client Secret。
- [ ] 若后端验签使用 nonce 或新要求，请先修改插件接口和后端协议后再开新版本；v1.0.0 按需求不设置 nonce。
- [ ] 成功后把真实设备型号、Android 版本、HBuilderX 版本、测试日期写入 changelog/交付报告。

### 4. 上架后复核

- [ ] 退出登录或在隐私窗口打开商品公开页，确认标题/关键词/价格/隐私声明正确显示。
- [ ] 用干净工程/账号走免费试用或购买后云打包，确认最终用户拿到的包真实可用。
- [ ] 将商品公开链接写到交付文档；配置真实客服/交流群（如需）。

## C. 阻塞项说明

- 当前无法替用户完成：DCloud 登录与实名、市场 ID 占用确认、真实付费上架、Google Cloud 控制台配置、真实 Google 账号授权与后端验签。
- 本机没有可用 Android SDK/ADB 设备（目前只有构建与类型检查工具），因此没有把“Kotlin 类型检查通过”写成“真机通过”。
- `README.md` 与更新记录已如实写明这个边界；公开宣传不得删去这一事实。

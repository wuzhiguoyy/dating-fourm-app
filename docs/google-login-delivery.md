# Android Google 登录 UTS 插件交付报告

日期：2026-12-23  
版本：`soulmdo-google-auth` 1.0.0  
依据：[Android Google 登录最小 UTS 插件开发说明](<app-google-login-uts-plugin.md>)

## 1. 交付内容

| 交付 | 位置 |
| --- | --- |
| 可发布的 `uni_modules` UTS 插件 | [soulmdo-google-auth](../src/uni_modules/soulmdo-google-auth) |
| 对外类型与错误码契约 | [interface.uts](../src/uni_modules/soulmdo-google-auth/utssdk/interface.uts) |
| Android 原生实现与 Gradle 依赖 | [index.uts](../src/uni_modules/soulmdo-google-auth/utssdk/app-android/index.uts)、[config.json](../src/uni_modules/soulmdo-google-auth/utssdk/app-android/config.json) |
| 插件市场详情/FAQ/兼容性 | [插件 readme.md](../src/uni_modules/soulmdo-google-auth/readme.md) |
| 更新记录与授权说明 | [changelog.md](../src/uni_modules/soulmdo-google-auth/changelog.md)、[内部授权与价格口径](marketplace/license-terms.md)（不放进付费插件包） |
| 主工程 Google 登录封装 | [src/utils/googleAuth.js](../src/utils/googleAuth.js)、[src/api/config.js](../src/api/config.js) |
| 主工程登录/注册页接入 | [login.vue](../src/pages/login/login.vue)、[register.vue](../src/pages/register/register.vue) |
| 上架标题、关键词、详情文案 | [marketplace/listing.md](marketplace/listing.md) |
| SEO 关键词地图与运营策略 | [marketplace/seo-playbook.md](marketplace/seo-playbook.md) |
| 12.00 / 49.99 双授权方案 | [marketplace/pricing.md](marketplace/pricing.md)、插件 `package.json` |
| 发布前人工操作与真机验收清单 | [marketplace/publish-checklist.md](marketplace/publish-checklist.md) |
| 可重复检查脚本与日志 | [qa/validate-google-auth.cjs](qa/validate-google-auth.cjs)、[qa/validate-google-auth.log](qa/validate-google-auth.log) |
| 可上传的市场插件包 | [release/soulmdo-google-auth.zip](../release/soulmdo-google-auth.zip)，SHA-256 见 [qa/release-sha256.txt](qa/release-sha256.txt) |

## 2. 已实现的行为

- 公开接口为 `signInWithGoogle(options)`，参数包含 `serverClientId`、`success`、`fail`、`complete`；成功结果只有 `{ idToken: string }`，失败为 `{ errCode, errMsg }`。
- Android 使用 `CredentialManager.create(activity)`，按需求传入：
  - `GetGoogleIdOption.Builder().setServerClientId(serverClientId)`
  - `.setFilterByAuthorizedAccounts(false)`
  - `.setAutoSelectEnabled(false)`
- 构造 `GetCredentialRequest`，并只在凭据是 `CustomCredential` 且 `type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL` 时取 `idToken`；空值、类型不符、解析异常均为失败。
- 启动前检查 `serverClientId`、Activity、Activity 状态与 Google Play 服务；GMS 缺失/禁用为 `1005`，需要升级为 `1006`。
- 取消 `1008`、无账号 `1007`、服务提供者/依赖配置异常 `1009`、无效凭据 `1010`、其他失败 `1099`；`complete` 在成功或失败后调用。
- 同一时间只保留一个请求，重复调用返回 `1004`，不覆盖进行中的请求。
- 失败只返回固定友好提示，不把原生异常、idToken 或其他凭据写入日志；不持久化 token；不包含 Client Secret；v1.0.0 按要求不设置 nonce。
- 主工程登录与注册页添加「使用 Google 继续」，仅 App 的 Android 运行时显示；成功后调用现有 `api.auth.googleLogin({ idToken })`，按 `onboardingCompleted` 分流。
- 主工程取消登录时不显示错误、不弹二次授权；无 GMS、需更新、无账号、配置异常等均有简体中文/繁体中文/英文提示；邮箱/密码登录仍保留。
- H5/PC、小程序、iOS 不调用该原生插件；H5 构建产物验证未包含 Android 原生桥接。

## 3. 对需求文档的一处必要工程校正

需求写明可用 `CredentialManager.create(context).getCredential(request, activity)`。实际核对 Google 官方 `androidx.credentials:credentials:1.3.0` 的字节码后：

- `getCredential(...)` 是 **Kotlin 挂起函数**，Java 可见签名带 `kotlin.coroutines.Continuation`，并非 Java/UTS 可直接调用的两参数方法；
- 1.3.0 对 Java/UTS 公开的异步入口是 `getCredentialAsync(context, request, cancellationSignal, executor, callback)`；
- 因此实现使用 `CredentialManager.create(activity)` + `getCredentialAsync(activity, request, null, ContextCompat.getMainExecutor(activity), callback)`，`activity` 作为 `Context` 传入。它执行同一 Credential Manager 流程，并保留需求要求的全部三个 option 设置、凭据类型校验与 `idToken` 提取逻辑。

这项改动不是扩大范围；它让代码真正匹配官方 1.3.0 API。UTS 转译为 Kotlin 后，Credential Manager/GoogleIdTokenCredential 等 Kotlin 类的属性必须用 `result.credential`、`credential.type`、`credential.data`、`googleCredential.idToken` 访问；首次独立 Kotlin 类型检查发现的 getter 调用问题已修正并复验。

## 4. 验证结果

| 验证 | 结果 | 证据 |
| --- | --- | --- |
| HBuilderX/uni-app H5 构建 | **通过**；输出无 `signInWithGoogleByJs` / `utssdk` 原生桥接泄漏 | [build-h5.log](qa/build-h5.log) |
| HBuilderX/uni-app App 构建 | **通过**；生成 Android `index.kt`、iOS 不支持回退、App JS 中 UTS 代理 | [build-app.log](qa/build-app.log) |
| UTS → Kotlin 转译 | **通过**；产出 Android 原生入口及代理 | 构建输出 [index.kt](../dist/build/app/uni_modules/soulmdo-google-auth/utssdk/app-android/src/index.kt) |
| Kotlin 真实类型检查 | **通过，exit 0**：Kotlin 2.2.0 编译生成的 `index.kt`，链接官方 Credential Manager 1.3.0、Google ID 1.1.1、Play services base 18.3.0、AndroidX Core 1.13.1、Android API 13 (Robolectric) classes | [kotlin-typecheck.log](qa/kotlin-typecheck.log) |
| 交付静态/产物校验 | **124 项全部通过**（含表单字数/标签数、最低 uni-app 版本、清单可粘贴值、付费插件包不含 `license.md`，以及上传 ZIP 根目录必须有 `utssdk/` 与 `index.uts` 入口标记的结构校验） | [validate-google-auth.log](qa/validate-google-auth.log) |
| JSON/包清单 | `package.json`、Android `config.json`、三份 locale 均解析通过 | QA 脚本与构建 |

Kotlin 类型检查的警告来自编译检查用的 `io.dcloud.uts.*` 桩（注解默认目标）及接口参数名，**没有编译错误**。UTS 运行时桩只在临时验证环境中使用，验证后已清理，不进入插件、市场包或 App。

### 尚未验证、不能写成已通过的部分

- **未发布到 DCloud 插件市场**：没有 DCloud 账号的登录/实名授权，未在真实商品页确认 12.00 / 49.99 是否生效。价格已写进市场清单，详见 [发布清单](marketplace/publish-checklist.md) 的手动步骤。
- **未完成真实 Google 账号授权/真机后端验签**：本机没有 Android 真机/模拟器及 Google Play 账号，也没有可用的 DCloud 自定义基座。因此已验证的是编译、类型、产物与静态契约，不宣称“真机通过”。需使用你的签名包与 Google Cloud 配置完成清单里的真机验收。
- **未实际收取/结算任何费用**，也未创建市场销量、评价或用户数据。

## 5. 两个授权价格

| 版本 | 市场字段 | 价格 |
| --- | --- | ---: |
| 普通授权版 | `dcloudext.sale.regular.price` | `12.00` 元 |
| 源码授权版 | `dcloudext.sale.sourcecode.price` | `49.99` 元 |

普通版适合只在授权应用中使用；源码版包含完整源码供审查和二开，但仍不能转售/对外分发。详见 [内部授权口径](marketplace/license-terms.md) 与 [价格方案](marketplace/pricing.md)。付费插件采用 DCloud 插件市场标准许可协议；按发布页要求，`license.md` 不放进付费插件包，最终以上传后的 DCloud 购买页与官方协议为准。

## 6. 主工程依赖与构建说明

- 新增开发依赖 `@dcloudio/uni-uts-v1@3.0.0-alpha-5030720261117001`（与工程其他 `@dcloudio` 包版本一致、精确锁定），使 App 资源构建可识别 UTS 插件；没有改变生产依赖版本。
- 项目 H5 与 App 的 `npm run build:*` 均已通过。真正的 Android APK/基座仍需 HBuilderX 云打包或自定义基座；本仓库新增的是 UTS 源码和前端接入，不是伪装成已完成的 APK。
- Google 公开 Web Client ID 仅放在 [src/api/config.js](../src/api/config.js)，未写进可销售的插件包。包名 `com.soulmdo.app`、release SHA-1 等登记信息按需求文档保存在说明中，不上传 Client Secret。

## 7. 下一步（需要你操作）

1. 按 [publish-checklist.md](marketplace/publish-checklist.md) 登录 DCloud、确认插件 ID、填写真实 QQ/联系方式，上传 `src/uni_modules/soulmdo-google-auth`。
2. 上传时确认商品页的两个价格字段为 12.00 与 49.99；使用 [listing.md](marketplace/listing.md) 的标题、关键词、隐私声明与详情文案。
3. 用真实 Google Cloud OAuth 配置、实际签名 Android OAuth 客户端、自定义基座/云打包真机走通登录与后端验签；把真机证据补进 changelog 后再宣称真机已验证。

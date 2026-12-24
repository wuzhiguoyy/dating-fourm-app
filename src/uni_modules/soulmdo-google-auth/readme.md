# Android Google 授权登录 UTS 插件｜谷歌登录

**uni-app（Vue 3）Android App 的原生 Google 登录 / 谷歌登录 UTS 插件。**  
调用 Google 官方 AndroidX Credential Manager 选择 Google 账号，取得 Google 签发的 **ID Token**，再交给你的业务后端验签并建立自己的登录会话。适合面向海外用户的 Android App、Google Play 应用，以及已有自建账号体系的 uni-app 项目。

不内嵌 WebView 登录，不需要 Firebase，不需要 `google-services.json`，不在 App 内保存 Client Secret。成功结果只有原始 `idToken`；插件不上传数据、不持久化令牌、不打印凭据。

## 功能亮点

| 能力 | 说明 |
| --- | --- |
| Android 原生 Google 授权登录 | 使用 Google 官方 Credential Manager 的 `GetGoogleIdOption`，不是 WebView 或账号密码模拟 |
| 首次登录可选账号 | `setFilterByAuthorizedAccounts(false)`，没有历史授权账号时也可选择账号或添加账号 |
| 不静默登录 | `setAutoSelectEnabled(false)`，每次由用户确认，不自动选择账号 |
| 仅返回必要凭据 | `success` 只返回 `{ idToken }`，不返回无法信任的客户端邮箱、昵称等资料 |
| 明确的环境失败 | 无前台 Activity、未安装或禁用了 Google Play 服务、服务需更新时给出固定错误码 |
| 可区分的错误体验 | 用户取消为 `1008`；无账号为 `1007`；可保留邮箱/密码登录作为兜底 |
| 防重复点击 | 已有登录进行中时返回 `1004`，不会覆盖当前原生请求 |
| 面向后端验签设计 | `serverClientId` 由调用方传入 Web OAuth Client ID，客户端不内置业务域名和业务账号 |
| 跨端安全降级 | 非 Android 调用只通过 `fail` 返回 `1002`，不会伪造登录成功 |
| 隐私友好 | 不向作者服务器发送数据，不记录 `idToken`、Authorization、Client Secret 等凭据 |

## 适用场景

- uni-app Vue 3 的 Android App 需要「使用 Google 继续」「Google 登录」「谷歌账号登录」入口。
- 已有邮箱、手机号或其他业务账号，需要让用户通过 Google ID Token 登录/注册。
- 后端已有或准备接入 Google ID Token 验签，不接受客户端提交的邮箱或 `success: true` 作为身份依据。
- 需要原生、可配置、无 Firebase 的 Google 登录 UTS / `uni_modules` 插件，而不是只适用于 H5 的 Google Identity Services。

**当前版本只实现 Android App，不支持 iOS。** 不把未实现的能力写进平台兼容表；如需 iOS、Web 或小程序登录，请分别采用适配的实现。

## 平台兼容性

| 项目 | 支持情况 |
| --- | --- |
| 宿主 | uni-app（Vue 3） |
| 页面 | App vue 页面 |
| Android | Android 6.0+（API 23+），设备需有可用 Google Play 服务 |
| iOS / HarmonyOS | 不支持（Android 专用） |
| Web（H5 / PC） | 不提供原生登录；H5/PC 请继续使用 Google Identity Services |
| 微信等小程序、快应用 | 不支持 |
| Vue 2、nvue、uni-app x | 未支持 |
| HBuilderX | 5.39.0（本项目构建验证版本） |

> 平台兼容表来自 `package.json` 的 `uni_modules.platforms`。源码中的非 Android 回退只有一个作用：导入后以 `errCode: 1002` 明确失败，而不是让调用方误以为登录成功。

## 安装

1. 在 HBuilderX 插件市场导入 `soulmdo-google-auth`，或把整个 `soulmdo-google-auth` 目录复制到工程的 `uni_modules/`。
2. 如果使用 Vite 命令行工程结构，则位于 `src/uni_modules/soulmdo-google-auth`。本仓库就是这种结构。
3. 确认工程的 Android 打包最低版本为 API 23 或以上。插件自带的 `utssdk/app-android/config.json` 已声明 `minSdkVersion: 23` 和三个 Android 依赖。
4. UTS 原生插件必须使用**自定义调试基座**运行调试，或直接**云打包**。HBuilderX 标准基座不包含本插件。

插件自带以下 Gradle 依赖。不要另放同名 jar/aar，也不需要 Firebase：

```text
androidx.credentials:credentials:1.3.0
androidx.credentials:credentials-play-services-auth:1.3.0
com.google.android.libraries.identity.googleid:googleid:1.1.1
com.google.android.gms:play-services-base:18.5.0
```

依赖由 `utssdk/app-android/config.json` 自动合并到云打包工程；本插件不新增 Android 权限。

## 接入前配置（Google Cloud）

1. 在 Google Cloud Console 配置 OAuth 同意屏幕并创建 OAuth 2.0 客户端。
2. 创建一个 **Web 应用** 类型的 OAuth 客户端。把它的 Client ID 作为 `serverClientId` 传给 `signInWithGoogle`，后端验签时也以它为预期 `aud`。
3. 为实际安装包创建 **Android** 类型的 OAuth 客户端：填写应用的真实包名和签名证书 SHA-1。**Android Client ID 不传给本插件。**
4. 调试证书、正式发行证书、Google Play App Signing 的 SHA-1 可能不同；分别登记实际用于安装包的签名。仅修改证书后忘记重新登记，是 Google 登录失败的常见原因。
5. 不需要把 Web Client Secret 放到 App 中；本插件只申请登录所需的 Google ID Token，不申请邮箱读取、Drive 等额外权限。

> 其他平台（如 H5/PC）的登录入口不属于本插件。它们可以继续使用现有的 Google Identity Services 流程，不要用本插件的 Android 原生接口代替。

## 最快接入示例

在 uni-app 的登录/注册页中调用。以下代码在 App 构建时引入插件，并只在 Android 上显示按钮：

```js
// #ifdef APP-PLUS
import { signInWithGoogle } from '@/uni_modules/soulmdo-google-auth'
// #endif

export default {
  data() {
    return {
      googleLoading: false,
      googleAvailable: false
    }
  },
  onLoad() {
    // #ifdef APP-PLUS
    this.googleAvailable = uni.getSystemInfoSync().platform === 'android'
    // #endif
  },
  methods: {
    continueWithGoogle() {
      if (this.googleLoading) return
      this.googleLoading = true

      // #ifdef APP-PLUS
      signInWithGoogle({
        // 替换为你自己的 Web 应用 OAuth Client ID
        serverClientId: 'YOUR_WEB_CLIENT_ID.apps.googleusercontent.com',
        success: ({ idToken }) => {
          // 仅把 idToken 通过 HTTPS 发给自己的后端；由后端验签并返回业务会话
          this.submitGoogleToken(idToken)
        },
        fail: (err) => {
          // 用户取消：保持登录页，不弹系统错误
          if (err.errCode === 1008) return
          if (err.errCode === 1005) {
            uni.showToast({ title: '设备缺少 Google Play 服务', icon: 'none' })
            return
          }
          uni.showToast({ title: err.errMsg, icon: 'none' })
        },
        complete: () => {
          this.googleLoading = false
        }
      })
      // #endif
    }
  }
}
```

`success` 中的 `idToken` 是 Google 签发的 JWT，不含业务会话。请在 `submitGoogleToken` 中调用自己的后端，例如本项目的 `api.auth.googleLogin({ idToken })`。后端验签成功后再保存 access token / 用户资料并跳转 onboarding 或首页。

> 不要用 `console.log(idToken)`、埋点、崩溃上报或本地存储记录令牌；不要把客户端返回的邮箱、昵称或 `success=true` 当作已验证身份。

## API 参考

### `signInWithGoogle(options)`

同步发起登录并返回 `void`。结果通过回调异步通知；不要在调用返回后立刻假设已登录。

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `serverClientId` | `string` | 是 | Google Cloud 中 **Web 应用类型**的 OAuth Client ID；传给 `GetGoogleIdOption.setServerClientId` |
| `success` | `(res: SignInWithGoogleSuccess) => void` | 否 | 取得并校验到非空 `idToken` 后调用 |
| `fail` | `(err: SignInWithGoogleFail) => void` | 否 | 参数无效、环境不可用、取消、无账号、原生错误或无效凭据时调用 |
| `complete` | `() => void` | 否 | 无论成功或失败，最后一定调用一次 |

成功结果：

```ts
type SignInWithGoogleSuccess = {
  idToken: string // 原样交给后端验签，不要记录或长期保存于前端
}
```

失败结果：

```ts
type SignInWithGoogleFail = {
  errCode: number
  errMsg: string
}
```

行为约定：

- `success` 与 `fail` 互斥，`complete` 在本次调用结束后只调用一次。
- 系统取消通过 `fail({ errCode: 1008 })` 返回，不应作为异常弹窗；页面保持登录页，可继续选 Google 或邮箱登录。
- 同一时间只保留一个进行中的原生请求。请求进行中再次调用，新的调用会收到 `1004`，原请求继续等待。
- API 只返回 `idToken`。邮箱、姓名、头像等资料不从此插件获取；如果后端需要邮箱，应从验签后的 ID Token 声明中读取。
- 不自动选择账号、不自动恢复登录状态、不请求额外 scopes、不获取 access token / refresh token / serverAuthCode。

### Android 实现步骤

Android 源码位于 `utssdk/app-android/index.uts`，按以下顺序执行：

1. 校验 `serverClientId` 非空，取得前台 `Activity` 并确认未 finishing/destroyed。
2. 用 Google Play services 的 `GoogleApiAvailability` 检查可用性；不可用或版本过旧分别使用 `1005` / `1006`。
3. 构造 `GetGoogleIdOption.Builder()`：
   - `.setServerClientId(serverClientId)`
   - `.setFilterByAuthorizedAccounts(false)`
   - `.setAutoSelectEnabled(false)`
   - 不设置 nonce（见下方版本边界）。
4. 构造 `GetCredentialRequest` 并通过 `CredentialManager.create(activity)` 创建管理器。
5. 使用 Credential Manager **1.3.0 的 `getCredentialAsync(activity, request, null, mainExecutor, callback)`**。这是该版本 Java/UTS 可调用的公开异步入口；其流程与 Kotlin 挂起版 `getCredential(request, activity)` 等价。`activity` 作为 `Context` 传入，回调在主线程执行。
6. 成功时要求返回对象为 `CustomCredential` 且 `type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL`，再调用 `GoogleIdTokenCredential.createFrom(credential.data).idToken`。
7. 返回非空 `idToken`；任何无效类型、空 token、解析异常都按失败处理。

## 错误码

| `errCode` | 含义 | 建议处理 |
| --- | --- | --- |
| `1001` | `serverClientId` 为空或无效 | 检查 Web Client ID 配置 |
| `1002` | 当前平台不支持原生 Android Google 登录 | 只在 Android App 显示/调用；其他端使用各自的登录方式 |
| `1003` | 没有可用前台 Activity | 等页面就绪后再调用，避免在 Activity 正在销毁时调用 |
| `1004` | 已有 Google 登录进行中 | 保持忙碌态或提示稍候；不要重复发起 |
| `1005` | 设备缺少可用的 Google Play 服务 | 提示设备缺少 Google Play 服务，保留邮箱/密码等兜底登录 |
| `1006` | Google Play 服务需要更新 | 提示更新 Google Play 服务后重试 |
| `1007` | 未找到可用 Google 账号/凭据 | 提示先在系统设置中添加 Google 账号 |
| `1008` | 用户取消系统授权 | 不提示错误、不弹第二次授权；保持当前登录页 |
| `1009` | 服务提供者配置异常 | 检查三个 Android 依赖是否已打进自定义基座/云打包、Gradle 依赖是否冲突 |
| `1010` | Google 返回的凭据类型不正确、为空或无法解析 | 检查 Web Client ID 和依赖完整性；不要当作登录成功 |
| `1099` | 其他原生失败 | 检查网络、GMS、包名、签名 SHA-1、Android OAuth 客户端登记；不要展示或记录原始令牌 |

`complete` 在这些失败后也会调用。取消和超时不会撤销已在 Google 端发生的授权；本版本不提供额外撤销授权接口。

## 必须完成后端验签

客户端的 `success` 不等于用户已通过你的服务端认证。请使用 Google 官方的后端验签库或可靠 JWT 库验证：

- RS256 签名与 Google 公钥；
- `iss` 为 Google 的签发者；
- `aud` 等于你传入的 Web Client ID；
- `exp` / 有效期与必要的时间校验；
- 如果要使用邮箱，检查 `email_verified`；用 `sub` 作为稳定账号绑定键；
- 拒绝过期、签名不匹配、audience 不匹配、算法不符合要求的令牌。

本项目已具备 `/api/v1/auth/google` 后端接入点；插件本身不访问该接口，也不内置任何业务域名。

## 版本边界与已知限制

- **只支持 Android App。** iOS、HarmonyOS、H5/PC、小程序、快应用、nvue、uni-app x 均不在 1.0.0 的支持范围。
- 不支持无 Google Play 服务的设备；不会降级到浏览器或客户端邮箱判断。
- 当前按需求采用最小版流程，**不设置 nonce**，不自动选择账号，不返回额外的 Google 用户资料。
- 只有 Google ID Token，不申请 Google 账号的其他 API 权限。
- 授权流程依赖 Google Cloud OAuth 配置、设备网络、Google Play 服务和实际安装包的包名/签名 SHA-1；这些不是插件单独可以替用户配置的内容。
- 真机授权与后端验签需要在接入者自己的 OAuth 项目、签名安装包与后端上完成。本版本已完成的编译验证范围见下节。

## 质量验证与验收

开发仓库中已完成的验证：

- HBuilderX 5.39 环境下的 uni-app App 构建链（Compiler 5.37）产出 Android UTS 代理和 `index.kt`；
- 使用**官方 Kotlin 2.2.0 编译器**，将生成的 `index.kt` 与官方 Credential Manager 1.3.0、Google ID 1.1.1、Play services base 18.3.0、AndroidX Core 1.13.1、Android API 13（Robolectric）的 classes 一起类型检查通过；
- H5 构建通过，且构建产物中未出现 Android 原生代理；
- 源码级检查确认没有 Client Secret、`console.log`、token 持久化、nonce 或伪造的登录成功结果；
- 早期付费市场版本的价格字段已移除；本插件现随 App 仓库以 MIT License 开源。

以上是编译与静态验证，**不等于真实 Google 账号授权或真机后端验收已通过**。真实上线前请按下面的清单完成：

| 验收项 | 期望 |
| --- | --- |
| Google Cloud 配置 | Web 客户端 ID 正确；Android 客户端登记了实际包名与签名 SHA-1 |
| 自定义基座/云打包 | 包含本插件及三个 Android 依赖，不是标准基座 |
| 正常 Google 登录 | 显示系统账号选择界面；`success` 返回非空 `idToken`；`complete` 一次；后端验签与业务登录成功 |
| 首次账号选择 | 无既有授权可添加/选择账号；非静默 |
| 取消 | 系统返回取消时回调 `1008`，登录页不显示错误，可再次发起 |
| 无 GMS/旧 GMS | 分别收到 `1005` / `1006`，邮箱登录仍可用 |
| 无账号 | 收到 `1007` 并提示添加 Google 账号 |
| 重复点击 | 只发起一次原生授权；额外调用返回 `1004`，不影响进行中的请求 |
| audience/签名错误 | 后端拒绝错误 audience；客户端配置错误时不会伪造成功 |
| 日志与存储 | 日志、埋点、本地存储中无 `idToken`、Authorization 或 Client Secret |

## 常见问题（FAQ）

**Q：这是 Google 一键登录吗？**  
不是静默登录。本插件会显示系统的 Google 账号选择界面，必须由用户选中账号并同意授权；`setAutoSelectEnabled(false)` 已显式关闭自动选择。

**Q：需要 Firebase 或 `google-services.json` 吗？**  
不需要。这是 AndroidX Credential Manager + Google ID 的原生方案，不是 Firebase Authentication。

**Q：需要 Client Secret 吗？**  
不需要，也不应把 Client Secret 放进 App。App 只拿到 `idToken`，服务端按 Google 规范验签。

**Q：为什么还要配置 Android OAuth 客户端？**  
`serverClientId` 使用 Web Client ID 作为 ID Token audience；但 Android 系统还要用应用的包名与签名 SHA-1 去匹配 Google Cloud 中的 Android OAuth 客户端。只填 Web Client ID 不够。

**Q：可以直接用返回的 email 判断登录吗？**  
不能。本插件不返回 email；服务端也不应信任客户端传入的邮箱。后端只看已验签的 ID Token 声明，以 `sub` 关联账号。

**Q：为什么 HBuilderX 标准基座报找不到插件？**  
UTS 原生插件不在标准基座里。请制作包含本插件的自定义调试基座，或使用云打包安装包。打包方式和 DCloud 最新规则为准。

**Q：点击后报签名、配置或 OAuth 相关错误怎么办？**  
依次检查：传入的 Web Client ID 是否属于同一个 Google Cloud 项目；Android OAuth 客户端包名是否完全一致；安装包的签名 SHA-1 是否登记（调试、发布、Play App Signing 分别检查）；设备能否访问 Google 服务。

**Q：用户取消后需要弹错误吗？**  
不需要。`fail` 的 `errCode` 为 `1008`，保持登录页并结束 loading 即可；不要弹“系统错误”，也不要自动再次拉起授权。

**Q：可以同时用于 H5/PC 吗？**  
不可以。本插件只有 Android 原生实现。H5/PC 继续使用现有 Google Identity Services。

**Q：支持 nonce 或静默恢复登录吗？**  
1.0.0 为最小登录版，不设置 nonce、不静默恢复登录。如后续加 nonce 防重放，需要后端同步校验和消费 nonce。

**Q：如何在 uni-app x / Vue 2 / nvue 中使用？**  
1.0.0 未支持，且不会把它们标成兼容。请选择面向对应宿主的实现。

## 开源许可

自 2026-12-24 起，本插件源码随 soulmdo App 仓库整体以 **MIT License** 开源；此前普通授权版 / 源码授权版的销售价格、授权绑定和不得公开分发条款不再适用。你可以在保留版权与许可声明的前提下自由使用、修改和再分发源码。

Google Cloud 项目、OAuth 配置、DCloud 云打包服务和实际设备上的 Google Play 服务不包含在本许可中，需要接入者自行配置并遵守对应服务条款。商业合作、社交 / 交友软件定制请联系微信 **wxgsdc**。

## 更新记录

见同目录的 `changelog.md`。当前版本：`1.0.0`。

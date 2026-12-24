# Android Google 登录最小 UTS 插件开发说明

## 目标

在 Android App 内通过 Google Credential Manager 取得 Google 签名的 `idToken`，交给 soulmdo 后端 `/api/v1/auth/google` 校验并登录/注册。

**只做 Android、只做登录取 token。** 不需要 iOS、不需要 Canvas、不需要 client_secret、不需要请求 Google 用户资料（邮箱等由后端从 ID Token 读取）。

## 要用的 Google 配置

- Web Client ID（这是 `serverClientId`）：
  `509117265154-th8ag6lt70mt2ijdu6cks1fjtunj1poh.apps.googleusercontent.com`
- Android OAuth 客户端：包名 `com.soulmdo.app`，SHA-1 使用 release 签名：
  `0E:BD:84:A4:5F:13:C1:58:0B:55:8D:9B:32:75:E7:67:F9:0D:F4:AD`
- Android Client ID 不传给 SDK。**不要把 Web Client Secret 放 App。**

## 建议的插件接口契约

建议创建 `dating-fourm-app/src/uni_modules/soulmdo-google-auth`，导出：

```ts
signInWithGoogle(options: {
  serverClientId: string;
  success?: (res: { idToken: string; email?: string }) => void;
  fail?: (err: { errCode: number | string; errMsg: string }) => void;
  complete?: () => void;
}): void
```

也可以用 Promise：

```ts
signInWithGoogle(options: { serverClientId: string }): Promise<{ idToken: string }>
```

最小实现至少返回 `idToken`；其余字段可省略。我们接页面时传 `serverClientId` 为上面的 **Web Client ID**。

## 最小业务步骤（Credential Manager）

1. 检查是否为 Android 且拿到 Activity/Context（`UTSAndroid.getUniActivity()`）；不是 Android 或没有前台 Activity 时 fail。
2. `GetGoogleIdOption.Builder()`：
   - `.setServerClientId(serverClientId)`（必须传 Web Client ID）
   - `.setFilterByAuthorizedAccounts(false)`（首次没有授权账号时也要能选账号）
   - `.setAutoSelectEnabled(false)`（不要自动静默登录）
   - 最小版不要设置 nonce；我们后端现在还没校验 nonce，后续要加需同步改后端
3. `GetCredentialRequest.Builder().addCredentialOption(option).build()`
4. `CredentialManager.create(context).getCredential(request, activity)`（用 activity context）
5. 成功返回的 `credential` 必须是 `CustomCredential`，且
   `credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL`
   → `GoogleIdTokenCredential.createFrom(credential.data).idToken`
6. 把 `idToken` 原样返回给 JS。用户取消/没有账号/Play 服务不可用/其他错误时 fail；取消不要弹错误提示。

官方 Android 依赖（可放 `utssdk/app-android/config.json` 的 `dependencies`）：

```text
androidx.credentials:credentials:1.3.0
androidx.credentials:credentials-play-services-auth:1.3.0
com.google.android.libraries.identity.googleid:googleid:1.1.1
```

Credential Manager 需要 Android 6.0/API 23 或以上（请确认 manifest 的 minSdk 或自定义基座支持）。Google ID token 依赖 Google Play 服务；无 GMS 的设备会 fail，不要回退到不安全的客户端邮箱判断。

参考：

- Google Credential Manager Sign in with Google:
  https://developer.android.com/identity/sign-in/credential-manager-siwg
- 官方 ID Token 校验建议：
  https://developers.google.com/identity/gsi/web/guides/verify-google-id-token

## App 侧登录业务（插件写好后由主工程接）

1. 用户点登录/注册页的「使用 Google 继续」。
2. 插件 `signInWithGoogle` 返回 `idToken`。
3. 前端调用现有 `api.auth.googleLogin({ idToken })` → `POST /api/v1/auth/google`。
4. 后端已经实现校验与账号逻辑：
   - 校验 RS256、iss、aud（= Web Client ID）、exp、email_verified
   - 先按 `google_sub` 找账号
   - 没有则用已验证邮箱绑定已有账号；同邮箱已绑其他 Google 账号会拒绝
   - 新邮箱自动创建 account/profile/privacy/locale
   - 校验受限状态；签发同一套 accessToken + refresh Cookie
   - 新账号/未完成资料账号返回 `onboardingCompleted=false`
5. 前端保存 `store.token`、`store.user`（`getMyProfile`），onboarding 未完成去 onboarding，否则去 discover。
6. 不要信任插件返回的 email；后端只认已验签的 `sub` / `email`。

后端返回结构与邮箱登录一致：

```json
{ "accessToken": "...", "accessTokenExpiresInSeconds": 7200,
  "currentUser": { "userId": "...", "onboardingCompleted": false } }
```

（请求会经过 App 现有的 RSA-OAEP/AES-GCM 加密 `request()`，插件不需要关心加密。）

## 错误处理

- 用户取消：`fail` 后保持登录页，不提示系统错误
- 无 Google Play 服务：提示「设备缺少 Google Play 服务」并保留邮箱/密码登录
- 无可用账号：提示添加 Google 账号
- 签名/包名不匹配：多数是 Android OAuth 客户端 SHA-1 不对；debug/正式/Play 签名要分别登记
- 不得在日志中输出 `idToken`、Authorization 或 client_secret

## 云打包/调试注意

- UTS 原生插件必须使用**自定义调试基座**或云打包，标准 HBuilderX 基座不包含它。
- 测试调试包时用其签名 SHA-1 在 Google Cloud 另建 Android OAuth 客户端；现在登记的是正式 release SHA-1。
- 改完插件后，App 登录页面还需要接 UI（必须 `#ifdef APP-PLUS` + Android）并云打包，H5/PC 仍用 Google Identity Services。

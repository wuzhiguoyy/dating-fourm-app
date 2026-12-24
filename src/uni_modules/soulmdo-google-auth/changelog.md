# 更新记录

## 1.0.0（2026-12-23）

- 首个 Android 版本：提供 `signInWithGoogle(options)`，通过 Google Credential Manager 取得 Google ID Token。
- 仅支持 Android App（Android 6.0 / API 23 及以上、Google Play 服务可用）与 uni-app Vue 3。
- Android 使用 `GetGoogleIdOption` + `GetCredentialRequest` + `getCredentialAsync`；不自动选择账号，不静默登录。
- 成功仅返回 `{ idToken }`；失败返回稳定 `errCode` 和 `errMsg`，包括取消 `1008`、GMS 不可用 `1005`、需更新 `1006`、无账号 `1007`、凭据无效 `1010`。
- 增加 `serverClientId` 非空校验、前台 Activity 检查、进行中请求防重入、原生异常安全映射。
- 增加非 Android 的诚实失败回退（`errCode: 1002`），不伪造成功。
- 不设置 nonce、不记录/持久化令牌、不包含 Client Secret；非 Android 平台不支持。
- 声明普通授权版价格 `12.00` 元、源码授权版价格 `49.99` 元，并补充平台兼容性、隐私声明、许可说明与接入文档。
- 验证：HBuilderX 5.39 App 构建链生成 Android Kotlin 与桥接代码；使用 Kotlin 2.2.0 与官方 Android 依赖做类型检查通过；H5 构建通过且未混入原生代理。

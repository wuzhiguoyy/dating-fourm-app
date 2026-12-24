> **历史归档（2026-12-24）：以下是早期付费插件上架计划，已不再适用。App 与 Google 登录插件现已整体以 MIT License 开源，下列价格、授权限制和运营安排均予废止。商业合作联系微信 wxgsdc。**

# HBuilder 插件市场上架文案

> 产品：`soulmdo-google-auth` 1.0.0  
> 类目：UTS 插件 → API 插件  
> 状态：**文案与清单已就绪，尚未在 DCloud 插件市场提交发布。**

## 一、直接填写的发布字段

| 字段 | 上架文案 |
| --- | --- |
| 插件 ID | `soulmdo-google-auth` |
| 显示名称（31 字符） | Android Google 授权登录 UTS 插件｜谷歌登录 |
| 简介（88 字符） | uni-app Android Google 授权登录 UTS 插件：用 Credential Manager 取 ID Token 交后端验签；区分取消、无 GMS、无账号。 |
| 标签（5 个，空格分隔） | `Google登录 谷歌登录 Google授权登录 Android CredentialManager` |
| 分类 | uts插件 / API插件（`dcloudext.type = "uts"`） |
| 普通授权版 | **12.00 元** |
| 源码授权版 | **49.99 元** |
| 适用宿主 | uni-app（Vue 3）、App vue 页面、Android 6.0+（API 23+） |
| 最低 HBuilderX | 5.39.0（`engines.HBuilderX`） |
| 广告声明 | 无 |
| 数据声明 | 插件不向作者服务器上传或保存任何数据。登录时由设备上的 Google Play 服务处理 Google 账号凭据，将 Google ID Token 返回给应用；是否提交给业务后端及后续数据处理由接入者决定。Google 服务适用 Google 隐私政策：https://policies.google.com/privacy |
| 权限声明 | 无。插件不新增 Android 系统权限；应用需具备网络访问能力以使用 Google 服务。 |
| 完整详情 | 使用插件目录 `readme.md` 的正文（与下方首屏保持一致） |

`package.json` 中已经写入上述标题、五个关键词、12.00 / 49.99 价格、`uts` 类型、平台兼容性、隐私与广告声明。发布时在 HBuilderX 发布窗口再次逐项核对。

> 发布表单限制（以截图为准）：显示名称最多 **40 个字符**，简介最多 **100 个字符**，标签最多 **5 个**、每个最多 **20 个字符**，多个标签用**空格**分隔。上面的标题 31 字符、简介 88 字符，标签中的 `CredentialManager` 特意不加空格，正好是 5 个标签。不要把 `Credential Manager` 带空格直接粘到标签输入框，否则会被拆成第 6 个标签。

## 二、详情页首屏（可直接粘贴）

**uni-app Android App 的 Google 登录 UTS 插件**

用 Google 官方 AndroidX Credential Manager 拉起系统账号选择，取得 Google ID Token，交给你的后端验签登录。

- **原生 Google 授权登录 / 谷歌登录**，不是 WebView 登录
- **只需一个 Web Client ID** 作为 `serverClientId`，不把 Client Secret 放进 App
- **不需要 Firebase、google-services.json**
- **取消、无 Google Play 服务、无账号、重复请求**都有稳定错误码
- **只返回 `{ idToken }`**，不采集、不上传、不持久化、不打印凭据
- **普通授权版 12.00 元；源码授权版 49.99 元**

支持 uni-app Vue 3 的 Android App（Android 6.0+、需 Google Play 服务）；本版本只做 Android，不支持 iOS、Web、小程序、uni-app x。

> [查看完整接入文档、API、错误码、兼容性与验收清单](<../../src/uni_modules/soulmdo-google-auth/readme.md>)

## 三、卖点排序（从上到下）

1. **先给结果**：Android + uni-app + 原生 Google 授权登录 + 返回 Google ID Token。
2. **再给信任**：Google 官方 Credential Manager，不是 WebView、不使用 Firebase、不存 Client Secret。
3. **再给工程细节**：取消 1008、无 GMS 1005、需更新 1006、无账号 1007，避免每一步都显示同一个“登录失败”。
4. **最后给价格**：普通授权版 12 元降低试用门槛；源码授权版 49.99 元服务需要看源码、重编译和二次开发的团队。两个版本都只销售 Android，不暗示 iOS 功能。

## 四、详情内容结构（与 `readme.md` 对应）

1. 功能亮点（表格）
2. 适用场景与明确边界
3. 平台兼容性（Android 6.0+ / Vue 3）
4. 安装、自定义基座与三个 Android 依赖
5. Google Cloud：Web Client ID、Android 包名与 SHA-1
6. 最快接入示例
7. API 参数、结果与行为约定
8. Android 实现步骤
9. 错误码与处理建议
10. 后端验签清单
11. 质量验证范围与真机验收表
12. 常见问题（含“不用 Firebase”“为什么不支持 iOS”“是否静默登录”）
13. 授权版本、价格与购买前提醒
14. 更新记录

## 五、提交前请补的真实信息

- 发布账号的 DCloud 作者信息、实名认证（平台要求）。
- `dcloudext.contact.qq` 目前为空；若有 QQ 客服或交流群，填入/写进详情页；没有则保留为空或删除 `contact.qq`，不要编造。
- 在插件市场确认 `soulmdo-google-auth` 未被占用（名称或插件 ID 若被占用需先调整为你的作者前缀，同时更新导入路径）。
- 用真实 Google Cloud 项目完成一次签名包真机授权和后端验签；把通过日期、HBuilderX 版本、测试 Android 版本补进更新记录。**不要**把编译通过写成“真机验证通过”。

## 六、发布页第二步：兼容性、价格、QQ 与更新日志

| 字段 | 填写内容 |
| --- | --- |
| 云端平台兼容性 | 阿里云、腾讯云、支付宝云 **全部不勾选**（本插件不依赖 uniCloud） |
| 普通授权版价格 | `12.00`（单位：元；不要保留默认 `0.00`，不要带“元”或货币符号） |
| 源码授权版 | 勾选“开启源码授权版”，在出现的价格输入框填 `49.99` |
| QQ | 选填。填真实的作者 QQ；没有就留空，**不要填手机号**。手机号只用于 DCloud 账号登录/实名等页面 |
| 插件版本 | `1.0.0` |
| 更新日志 | 粘贴下方的精简 Markdown，**不要写版本号和日期**，也不要粘贴 README 全文 |

平台提示普通授权版价格默认 24 小时内仅支持修改一次，提交前请再次核对 `12.00` 与 `49.99`。若需要及时回复开发者咨询，按页面提示安装/登录 uni-im，保持 DCloud 账号通知可用。

更新日志输入框可粘贴：

```markdown
- 首个 Android 版本：通过 Google Credential Manager 获取 Google ID Token，交由业务后端验签。
- 支持 Android 6.0+ 与 uni-app Vue 3；仅 Android App，不包含 iOS、Web、小程序。
- 提供取消、无 Google Play 服务、服务需更新、无可用账号、无效凭据等稳定错误码。
- 增加重复请求保护；不自动选择账号，不记录或持久化 idToken，不含 Client Secret。
```

## 七、发布页第三步：宿主版本、平台兼容性与预览图

| 字段 | 填写内容 |
| --- | --- |
| npm 地址 | 留空（本插件未发布到 npm） |
| git 仓库地址 | 留空；有真实公开仓库再填，不要填本地路径 |
| 支持的 uni-app 版本 | 只勾选 **uni-app**，不要勾选 **uni-app x** |
| uni-app 最低兼容版本 | 选 **5.39**（如果下拉写成完整版本号就选 5.39.x；这是本项目实际验证的 HBuilderX 基线，不要为了扩大流量勾选未经验证的旧版本） |
| 前端平台兼容性 | 点击“点击展开”，按下表设置；只支持 uni-app Vue 3 的 Android App vue 页面 |
| 是否适配宽屏 | 否 |
| 是否支持多语言 | 否（插件返回的 `errMsg` 目前为中文；主工程的按钮文案虽已做多语言，不等于插件本身支持多语言） |
| 是否适配暗黑模式 | 否 |
| 详情页面展示预览图 | 有可用预览图时保持勾选；没有图且平台允许跳过时再取消勾选 |
| 插件预览截图 | 传 1–3 张统一尺寸的真实/明确标示为示意的 PNG/JPG/GIF，每张不大于 1MB、尺寸不小于 480×800；不要用竞品的截图 |

“前端平台兼容性”展开后，可以先点“全部不支持”，再把 **Vue → vue3**、**App → vue**、**App → Android** 这三项改为“支持”。完整目标选择：

| 平台组 | 应选择 |
| --- | --- |
| uni-app Vue | Vue 2 不支持，Vue 3 支持 |
| Web / H5 | Chrome、Safari 均不支持 |
| App | App vue 支持；Android 支持（最低 Android 6.0 / API 23）；nvue、iOS、HarmonyOS 不支持 |
| 小程序 | 微信、支付宝、抖音、百度、快手、京东、QQ、飞书、鸿蒙元服务、小红书均不支持 |
| 快应用 | 华为、联盟均不支持 |
| uni-app x | 全部不支持 |

如果平台版本的下拉项不是按“支持/不支持”而是让你填最低版本：Android 填 `6.0`（或 API `23`），其余平台选不支持/不勾选。

## 八、上传文件对应关系（发布页文件选择）

| 发布页字段 | 选择哪个文件 |
| --- | --- |
| 插件包（必填） | `release/soulmdo-google-auth.zip`。这是标准 ZIP，压缩包**根目录直接**包含 `package.json`、`readme.md`、`changelog.md`、`utssdk/` 源码/配置，以及用于通过发布校验的根目录入口标记 `index.uts`（不要再套一层 `soulmdo-google-auth/` 文件夹，否则 HBuilderX 会报“插件根目录需要存在 utssdk 目录”；缺少根入口标记会报“需存在 index.uts 文件”）；文件名用插件 ID，不含中文，**不含 `license.md`**（付费插件用市场标准协议，发布页明确要求不要在包根目录放它） |
| 插件使用说明（必填） | `src/uni_modules/soulmdo-google-auth/readme.md`。UTF-8 Markdown，无图床/外链图片，不依赖 uniCloud；不要上传根目录的发布清单、交付报告或 QA 日志作为使用说明 |
| 插件使用示例工程（选填） | **留空**。当前版本没有单独交付可上传的完整示例工程；主工程集成代码只作为开发参考，不能把整个主工程/`node_modules`/`dist` 当作示例包上传 |

## 九、发布页最后三项声明（可直接粘贴）

**1. 本插件需要申请的系统权限列表：**

```text
无
```

本插件不新增 Android 系统权限；它只通过 Google Play 服务与 Credential Manager 完成登录。宿主 App 本来就需要联网，但不需要为本插件额外申请存储、通讯录等权限。

**2. 本插件采集的数据、发送的服务器地址、以及数据用途说明：**

```text
插件自身不采集、不上传、不保存任何用户数据，不向作者服务器发送数据。登录时，设备上的 Google Play 服务（Google Identity / Credential Manager）会处理 Google 账号认证所需的信息与凭据，具体数据处理及服务器由 Google 按其隐私政策执行，详情请参考：https://policies.google.com/privacy 。插件只将 Google ID Token 返回给接入的应用；是否发送给业务后端及后续用途由接入者决定。
```

**3. 本插件是否包含广告，如包含需详细说明广告表达方式、展示频率：**

```text
无
```

以上声明与 `package.json` 的 `dcloudext.declaration` 保持一致。第三方 Google SDK 的数据处理已如实说明，不能简单写成“插件不采集任何数据”而回避 SDK。

> **历史归档（2026-12-24）：以下是早期付费插件上架计划，已不再适用。App 与 Google 登录插件现已整体以 MIT License 开源，下列价格、授权限制和运营安排均予废止。商业合作联系微信 wxgsdc。**

# 双授权价格方案

## 售价

| DCloud 销售字段 | 版本 | 人民币价格 | 目标买家 |
| --- | --- | ---: | --- |
| `dcloudext.sale.regular.price` | 普通授权版 | **12.00** | 只需要在一个已授权 Android 应用里使用 Google 登录、不需要查看或修改 UTS 源码的开发者 |
| `dcloudext.sale.sourcecode.price` | 源码授权版 | **49.99** | 需要审查 UTS 原生调用、学习 Credential Manager 接入、按自己工程规范做二开的团队 |

价格已写入 `src/uni_modules/soulmdo-google-auth/package.json`：

```json
"sale": {
  "regular": { "price": "12.00" },
  "sourcecode": { "price": "49.99" }
}
```

> 实际售价以上传后 DCloud 发布页面的金额与购买页为准。本次没有 DCloud 登录态，**没有执行真实发布或价格提交**；上传时请在 HBuilderX 发布窗口确认这两个字段被读取，而不是变成默认 0 元。

## 两个版本共同包含

- Android + uni-app Vue 3 的 `signInWithGoogle` UTS API。
- 通过 Google 官方 Credential Manager 取 Google ID Token 的流程。
- 账号选择（非静默）、取消 `1008`、GMS 不可用 `1005`、需更新 `1006`、无账号 `1007` 等错误区分。
- README、错误码、平台兼容性、隐私/权限声明、changelog。
- 一个授权应用（DCloud AppID + 包名绑定）的使用权，具体以 DCloud 付费插件购买协议为准。

## 两个版本的区别

| 项目 | 普通授权版 12.00 元 | 源码授权版 49.99 元 |
| --- | --- | --- |
| 在已授权的应用中云打包/使用 | 是 | 是 |
| DCloud 自动加密、看不到源码 | 是 | 否，可取得完整源码 |
| 阅读、审查 UTS/Kotlin 流程 | 否 | 是 |
| 在已授权应用范围内按需二次开发 | 以 DCloud 规则及许可为准 | 是 |
| 转售、出租、对外分发或以本插件为基础发布竞争插件 | 否 | 否 |
| 绑定新的 AppID/包名 | 按 DCloud 规则另行购买授权 | 按 DCloud 规则另行购买授权 |

官方参考：[DCloud 制作和发布插件指南 · UTS 插件](https://doc.dcloud.net.cn/uni-app-x/plugin/publish.html#uts)、[uni_modules package.json](https://uniapp.dcloud.net.cn/plugin/uni_modules.html)、[付费插件说明](https://uniapp.dcloud.net.cn/plugin/plugin-ext-introduction.html#payment)。平台规则可能更新，上架前以控制台展示为准。

## 定价表达（上架文案可直接用）

> **普通授权版 12 元**：在授权应用中使用 Google 原生登录插件，适合大多数独立开发者和中小团队。  
> **源码授权版 49.99 元**：适合需要查看、审查和二次开发 UTS 源码的团队；授权范围仍绑定你的应用，不是无限分发权。

不设置“0 元永久商用”等与平台价格冲突的宣传；若开启免费试用，明确写“试用仅用于自定义基座验证，正式发布需购买授权”。

## 成本与边界提醒

- 两个版本都不包含 Google Cloud、Google Play 服务、云打包额度、业务后端验签服务。
- UTS 付费插件由 DCloud 加密，普通授权版通常需要云端传统打包；不能承诺支持离线打包或安心打包。
- 当前版本是 Android-only，不因为源码授权而自动获得 iOS 代码或未来版本。
- 价格 12.00 / 49.99 是上架配置，不是实际已收款；不要以本次交付截图宣称已有销量或评价。

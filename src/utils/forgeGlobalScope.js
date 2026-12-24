// node-forge 的 util.js 在模块顶层用 `self` / `window` 查找全局对象，
// 再读取它的 crypto / msCrypto。uni-app App 运行时没有这两个别名，
// globalScope 会变成 undefined，random.js 初始化时直接抛异常，整个入口白屏。
// 在引入 node-forge 之前把 self 指向 globalThis（仅 App 端，H5 本来就有 self）。
// #ifdef APP-PLUS
(function () {
  const scope = typeof globalThis !== 'undefined'
    ? globalThis
    : (typeof Function === 'function' ? Function('return this')() : null);
  if (scope && (typeof scope.self === 'undefined' || scope.self === null)) {
    scope.self = scope;
  }
  // node-forge 的 jsbn.js 在非 Node 环境会不经 typeof 保护直接读 navigator.appName。
  // App 端没有 navigator；补一个最小浏览器标识即可走标准 am3 大整数分支。
  if (scope && (typeof scope.navigator === 'undefined' || scope.navigator === null)) {
    scope.navigator = { appName: 'Netscape', userAgent: '' };
  }
})();
// #endif

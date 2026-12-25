/**
 * uni-app 的 App / 小程序端不支持 vue-i18n 的 {name} 字符串插值，必须用 Messages Functions。
 * 把 locale JSON 中带占位符的消息统一转成函数，H5 和各端都能正确插值。
 */
const HAS_PLACEHOLDER = /\{[A-Za-z_][A-Za-z0-9_]*\}/;
const PLACEHOLDER = /\{([A-Za-z_][A-Za-z0-9_]*)\}/g;

export function prepareMessages(messages) {
  const prepared = {};
  for (const [key, value] of Object.entries(messages)) {
    if (typeof value === 'string' && HAS_PLACEHOLDER.test(value)) {
      prepared[key] = ({ named }) => value.replace(PLACEHOLDER, (_, name) => String(named(name) ?? ''));
    } else {
      prepared[key] = value;
    }
  }
  return prepared;
}

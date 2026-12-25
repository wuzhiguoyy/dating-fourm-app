/**
 * App-Plus 的 plus.io.File.slice 会把 end 字节也包含进来，满片会比预期多 1 字节，
 * 正好超过服务端 5MiB 的 part 上限。按预期长度收紧，别的平台长度相等时原样返回。
 */
export function trimToLength(buffer, expectedLength) {
  if (!buffer || buffer.byteLength <= expectedLength) return buffer;
  return buffer.slice(0, expectedLength);
}

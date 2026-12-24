const ratioCache = new Map();

/**
 * H5/App-Vue 的 WebView 可以用原生 video 元素读取远程视频尺寸；
 * 只加载 metadata，不下载整个视频。小程序没有 document，会直接返回 0。
 */
export function probeVideoAspect(url) {
  if (!url) return Promise.resolve(0);
  if (ratioCache.has(url)) return ratioCache.get(url);
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return Promise.resolve(0);

  const promise = new Promise(resolve => {
    const video = document.createElement('video');
    let settled = false;
    const finish = ratio => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { video.removeAttribute('src'); video.load(); } catch (_) {}
      try { video.remove(); } catch (_) {}
      if (!ratio) ratioCache.delete(url);
      resolve(ratio);
    };
    const timer = setTimeout(() => finish(0), 8000);
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.style.position = 'fixed';
    video.style.left = '-9999px';
    video.style.width = '1px';
    video.style.height = '1px';
    video.style.opacity = '0';
    video.addEventListener('loadedmetadata', () => {
      const w = Number(video.videoWidth);
      const h = Number(video.videoHeight);
      finish(w > 0 && h > 0 ? Math.max(0.2, Math.min(5, w / h)) : 0);
    }, { once: true });
    video.addEventListener('error', () => finish(0), { once: true });
    video.src = url;
    try { document.body.appendChild(video); } catch (_) {}
  });
  ratioCache.set(url, promise);
  return promise;
}

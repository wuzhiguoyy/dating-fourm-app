import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import uniPlugin from '@dcloudio/vite-plugin-uni';

// 该包的 CJS 导出在 ESM 下会多包一层 default；HBuilderX 的普通 CJS 配置不需要这一层。
const uni = uniPlugin.default || uniPlugin;

function putUpload(target, headers, body) {
  return new Promise((resolve, reject) => {
    const transport = target.protocol === 'https:' ? https : http;
    const request = transport.request({
      protocol: target.protocol,
      hostname: target.hostname,
      port: target.port || (target.protocol === 'https:' ? 443 : 80),
      path: target.pathname + target.search,
      method: 'PUT',
      headers
    }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({
        status: response.statusCode || 502,
        contentType: response.headers['content-type'] || 'text/plain',
        body: Buffer.concat(chunks)
      }));
      response.on('error', reject);
    });
    request.on('error', reject);
    request.setTimeout(600000, () => request.destroy(Object.assign(new Error('upstream upload timeout'), { code: 'ETIMEDOUT' })));
    request.end(body);
  });
}

function uploadProxy(req, res, minioEndpoint) {
  let target;
  try {
    target = new URL(new URL(req.url, 'http://local').searchParams.get('url'));
    const allowed = new URL(minioEndpoint);
    if (target.host !== allowed.host) { res.writeHead(400).end('upload host not allowed'); return; }
    if (!['http:', 'https:'].includes(target.protocol)) { res.writeHead(400).end('unsupported upload protocol'); return; }
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('error', error => {
      console.error('[upload-proxy] request failed', { code: error?.code || '', message: error?.message || String(error) });
      if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('上传服务暂不可用，请稍后再试');
    });
    req.on('end', async () => {
      try {
        const body = Buffer.concat(chunks);
        const result = await putUpload(target, {
          'Content-Type': req.headers['content-type'] || 'application/octet-stream',
          'Content-Length': String(body.length)
        }, body);
        res.writeHead(result.status, { 'Content-Type': result.contentType, 'Content-Length': String(result.body.length) });
        res.end(result.body);
      } catch (error) {
        console.error('[upload-proxy] upstream failed', { host: target.host, code: error?.code || '', message: error?.message || String(error) });
        if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('上传服务暂不可用，请稍后再试');
      }
    });
  } catch (error) {
    console.error('[upload-proxy] invalid request', { code: error?.code || '', message: error?.message || String(error) });
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('上传服务暂不可用，请稍后再试');
  }
}

function uploadProxyPlugin(minioEndpoint) {
  return {
    name: 'soulmdo-h5-upload-proxy',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'PUT' || !req.url) return next();
        const pathname = new URL(req.url, 'http://local').pathname;
        if (pathname !== '/upload') return next();
        uploadProxy(req, res, minioEndpoint);
      });
    }
  };
}

const SEO_FILES = ['robots.txt', 'sitemap.xml', 'site.webmanifest'];

function seoPublicPlugin() {
  return {
    name: 'soulmdo-h5-seo-public',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'GET' || !req.url) return next();
        const pathname = new URL(req.url, 'http://local').pathname;
        if (!SEO_FILES.includes(pathname.slice(1))) return next();
        const source = path.resolve(process.cwd(), 'public', pathname.slice(1));
        if (!fs.existsSync(source)) return next();
        const types = { '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8' };
        res.writeHead(200, { 'Content-Type': types[path.extname(source)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
        fs.createReadStream(source).pipe(res);
      });
    },
    closeBundle() {
      const outDir = path.resolve(process.cwd(), 'dist', 'build', 'h5');
      if (!fs.existsSync(outDir)) return;
      for (const name of SEO_FILES) {
        const source = path.resolve(process.cwd(), 'public', name);
        if (fs.existsSync(source)) fs.copyFileSync(source, path.join(outDir, name));
      }
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = process.env.API_PROXY_TARGET || env.API_PROXY_TARGET || 'http://127.0.0.1:8383';
  const wsTarget = process.env.WS_PROXY_TARGET || env.WS_PROXY_TARGET || 'ws://127.0.0.1:8384';
  const uploadApiTarget = process.env.UPLOAD_API_PROXY_TARGET || env.UPLOAD_API_PROXY_TARGET || 'http://127.0.0.1:8787';
  const minioEndpoint = process.env.MINIO_ENDPOINT || env.MINIO_ENDPOINT || 'http://192.168.0.101:9000';
  return {
    plugins: [uni(), uploadProxyPlugin(minioEndpoint), seoPublicPlugin()],
    server: {
      port: 5175,
      proxy: {
        '/api': { target: apiTarget, changeOrigin: true },
        '/upload-api': {
          target: uploadApiTarget,
          changeOrigin: true,
          rewrite: path => path.replace(/^\/upload-api/, '')
        },
        '/ws': { target: wsTarget, ws: true, changeOrigin: true }
      }
    }
  };
});

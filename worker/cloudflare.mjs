const DEFAULT_PATHS = {
  apiPrefix: '/dating-api/',
  ws: '/dating-ws',
  upload: '/upload'
};

function httpsOrigin(value) {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.origin : null;
  } catch (_) {
    return null;
  }
}

function addForwardedHeaders(target, incoming) {
  const ip = incoming.headers.get('cf-connecting-ip');
  target.headers.delete('host');
  target.headers.set('x-forwarded-proto', 'https');
  if (ip) {
    target.headers.set('x-real-ip', ip);
    target.headers.set('x-forwarded-for', ip);
  }
}

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);
    const pathname = incoming.pathname;
    let kind = '';

    if (pathname.startsWith('/api/')) kind = 'api';
    else if (pathname === '/ws') kind = 'ws';
    else if (pathname === '/upload') kind = 'upload';

    if (!kind) return env.ASSETS.fetch(request);

    if (kind === 'upload' && request.method !== 'PUT') {
      return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'PUT' } });
    }

    const origin = httpsOrigin(kind === 'upload' ? env.UPLOAD_ORIGIN : env.UPSTREAM_ORIGIN);
    if (!origin) {
      return new Response(kind === 'upload' ? 'Upload origin is not configured' : 'Upstream origin is not configured', {
        status: 500,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }

    try {
      if (kind === 'api') {
        const target = new URL(origin + DEFAULT_PATHS.apiPrefix + pathname.slice('/api/'.length) + incoming.search);
        const upstreamRequest = new Request(target, request);
        upstreamRequest.headers.delete('origin');
        upstreamRequest.headers.delete('referer');
        upstreamRequest.headers.delete('connection');
        addForwardedHeaders(upstreamRequest, request);
        return await fetch(upstreamRequest);
      }

      if (kind === 'ws') {
        const upstreamRequest = new Request(new URL(origin + DEFAULT_PATHS.ws + incoming.search), request);
        addForwardedHeaders(upstreamRequest, request);
        // Present an allowlisted production Origin for the staging hostname's signaling handshake.
        const wsOrigin = httpsOrigin(env.WS_ORIGIN_OVERRIDE);
        if (wsOrigin) upstreamRequest.headers.set('origin', wsOrigin);
        return await fetch(upstreamRequest);
      }

      // Stream PUT /upload?url=... to its dedicated upload origin without buffering it in the Worker.
      const upstreamRequest = new Request(new URL(origin + DEFAULT_PATHS.upload + incoming.search), request);
      addForwardedHeaders(upstreamRequest, request);
      return await fetch(upstreamRequest);
    } catch (error) {
      console.error('Worker upstream request failed', { kind, path: pathname, message: String(error) });
      return new Response('Upstream unavailable', { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  }
};

# Cloudflare H5 staging Worker

This is a **test-only staging path** for `m.soulmdo.com`. It does not change production Nginx, DNS, the TURN server, or the production H5 domain. Use a separate test hostname such as `cf-h5.soulmdo.com`.

## Architecture

The Worker serves the compiled H5 output from Workers Static Assets and keeps dynamic requests same-origin:

| Public path | Worker destination |
| --- | --- |
| `/api/*` | `UPSTREAM_ORIGIN/dating-api/*` |
| `/ws` | `UPSTREAM_ORIGIN/dating-ws` |
| `/upload?url=...` | `UPLOAD_ORIGIN/upload?url=...` (streamed PUT) |
| everything else | `dist/build/h5` static assets |

`UPSTREAM_ORIGIN` is an HTTPS origin configured in the Cloudflare Worker's **Variables and Secrets** settings. It is intentionally not committed to this public repository. `keep_vars` keeps that dashboard-managed variable across Wrangler deployments.

`UPLOAD_ORIGIN` is the HTTPS origin that serves the streaming upload helper (`https://m.soulmdo.com` in `wrangler.jsonc` for this staging Worker). It is separate from `UPSTREAM_ORIGIN` because the API origin (`nebu.nat100.top`) does not accept PUT requests on `/upload`.

## Cloudflare build settings

- Worker name: `dating-fourm-app`
- Build command: `npm run build:h5`
- Deploy command: `npx wrangler deploy`
- Static assets directory: `dist/build/h5`

The `dist` directory is ignored by Git and is rebuilt from source during the Cloudflare build. The Worker serves browser assets from the built directory only.

## WebSocket Origin

The signaling server checks its own `Origin` allowlist during the WebSocket handshake. The test hostname `https://cf-h5.soulmdo.com` is not on that list, so `WS_ORIGIN_OVERRIDE` in `wrangler.jsonc` makes the Worker present the already-allowed `https://m.soulmdo.com` origin **for `/ws` only**. This is a staging-only workaround; it does not change the signaling server or its allowlist, and it does not alter API or upload Origin handling. A real `m.soulmdo.com` Worker will send the same origin that production already allows.

## Before switching a real domain

1. Confirm the Cloudflare Worker can reach `UPSTREAM_ORIGIN` over HTTPS for `/api/*` and `/ws`.
2. Confirm `UPLOAD_ORIGIN` is set and its upload helper accepts `PUT /upload?url=...` with the same path and query.
3. Bind only a test hostname first and add `X-Robots-Tag: noindex` for that hostname.
4. Test login, refresh, Google/H5 login, moments, profiles, private chat, WebSocket reconnect, image upload and video upload on a real phone, mobile data and WeChat browser.
5. Verify WebRTC call start/answer/hangup. Media still depends on direct P2P or the Tencent Singapore TURN server; Workers do not proxy STUN/TURN.

Run the routing tests locally:

```powershell
npm run test:worker
```

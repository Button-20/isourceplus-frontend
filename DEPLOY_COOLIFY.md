# Deploying to Hetzner VPS with Coolify

Migration guide: **Vercel → Hetzner Cloud VPS running Coolify**. This repo already
contains everything the app needs — a self-contained Node service (`server.js`)
that serves the built SPA and reverse-proxies `/api` + `/ws` to the backend with
first-party cookie handling. Coolify just needs a Docker image of it, which the
new `Dockerfile` provides. **No app-code changes are required.**

Why a Node service and not static hosting: the backend authenticates with
HttpOnly cookies that browsers only store/send first-party, and the notification
WebSocket needs proxying. Static hosting alone breaks login (see `render.yaml`
and `server.js` comments).

---

## 0. VPS prerequisites

- Ubuntu 22.04 / 24.04, **≥ 2 GB RAM** (4 GB comfortable — Coolify itself uses ~0.5–1 GB).
- SSH root access.
- A domain/subdomain you can point at the VPS (e.g. `frontend.isourceplus.com`).

Firewall — allow only what's needed:

```bash
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP  (Coolify proxy / Let's Encrypt)
sudo ufw allow 443/tcp   # HTTPS (Coolify proxy)
sudo ufw allow 8000/tcp  # Coolify dashboard (restrict later!)
sudo ufw enable
```

## 1. Install Coolify

One-liner from the official docs ([coolify.io/docs](https://coolify.io/docs)) —
installs Docker Engine + Coolify:

```bash
curl -fsSL https://cdn.coollabs.io/coolify/install.sh | sudo bash
```

Open `http://<VPS-IP>:8000` and finish onboarding. **Create a strong password
and enable 2FA**; keep port 8000 firewalled to your own IP/VPN when possible.

## 2. DNS (do this first — Let's Encrypt needs it)

Point an A record at the VPS IP, e.g.:

```
frontend.isourceplus.com  →  A  →  <VPS-IP>   (TTL 300 for now)
```

Use the **same hostname** you'll put in Coolify's Domains field below.

## 3. Create the app in Coolify

1. **Projects → + New Project** (e.g. `isourceplus`).
2. **+ New → Public Repository** (or connect the GitHub App for private repos).
   - Repository: `<your-org>/isourceplus-frontend`
   - Branch: the branch Vercel deploys from today.
   - Build Pack: **Dockerfile** (auto-detected once `Dockerfile` is pushed).
3. **Ports Exposes:** `10000` (matches `PORT` in `server.js`).
4. **Domains:** `https://frontend.isourceplus.com` — Coolify proxies 80/443 and
   provisions the Let's Encrypt certificate automatically.
5. **Healthcheck:** path `/healthz`, port `10000` (app Settings → Healthcheck).

## 4. Environment variables

Set these on the app (Environment Variables tab). Coolify injects them into the
**build** as well as the container, so the `VITE_*` values are baked into the
bundle during `npm run build`.

| Variable | Value | Notes |
|---|---|---|
| `VITE_SERVER_URL` | `https://app.isourceplus.net/` | Build-time. Backend origin. |
| `VITE_APP_URL` | `https://isourceplus.com` | Build-time. Public frontend origin. |
| `VITE_TURNSTILE_SITE_KEY` | `0x4AAAAAAGCu0BpFx2Fpw-9A` | Build-time. See ⚠️ below. |
| `VITE_PRELAUNCH` | `false` | Build-time. Opens the full app. |
| `VITE_WS_URL` | *(unset)* | The proxy handles `/ws` now — same-origin sockets with the auth cookie. |
| `API_TARGET` | `https://app.isourceplus.net` | Runtime. Backend the `/api` proxy forwards to (also the baked default). |

Rules of thumb:

- **Changing any `VITE_*` needs a redeploy** (a new build). If a change doesn't
  show up, hit **Redeploy with Force Rebuild** once.
- ⚠️ **Cloudflare Turnstile:** site keys are hostname-locked. Add
  `frontend.isourceplus.com` to the allowed hostnames of the Turnstile widget in
  the Cloudflare dashboard **before** testing login/signup, or the widget fails.
- ⚠️ Backend CORS/ALLOWED_HOSTS: `server.js` presents proxied requests as
  same-origin (backend host), so no backend change should be needed — but if
  anything 400s, check the backend's `ALLOWED_HOSTS`/CORS for the **new frontend
  domain** anyway.

## 5. Deploy and verify

Press **Deploy**, watch the build logs (npm ci → vite build → `[server] listening
on :10000`). Then walk this checklist against `https://frontend.isourceplus.com`:

- [ ] `/healthz` returns `{"status":"ok"}` (also shown green in Coolify).
- [ ] Landing page loads; assets are the fresh build.
- [ ] **Login works** — DevTools → Application → Cookies shows the `isource-plus-*`
      cookies on *this* domain (first-party).
- [ ] **Notifications** — the `/ws/notifications/` socket connects through the
      proxy (Network tab: `wss://frontend.isourceplus.com/ws/...`), not directly
      to the backend.
- [ ] **Upload a file > 4.5 MB** — succeeds now (Vercel's serverless 413 cap is gone).
- [ ] **Logout works** (the proxy injects the HttpOnly refresh token).

## 6. Cutover

1. Keep Vercel live until the checklist passes.
2. Point the **production domain** (e.g. `isourceplus.com`) A record at the VPS
   IP (lower TTL beforehand). Update `VITE_APP_URL` → redeploy if it changes.
3. Watch for a few days, then in a cleanup PR: delete `vercel.json` and `api/`
   (keep `render.yaml`/`server.js` — they're the portable deploy contract).
4. Optionally delete the Vercel project.

## 7. Ongoing ops (the "you own a server now" part)

- **Backups:** Coolify → Backups (daily for the Coolify DB; the app itself is
  stateless — its only state is the image + env vars).
- **OS updates:** enable `unattended-upgrades` on the VPS.
- **Dashboard security:** restrict port 8000 to your IP/VPN (ufw), or only
  expose it temporarily when administering.
- **Rollbacks/deploys:** all in the Coolify UI — git push (or auto-deploy webhook)
  triggers builds; one click rolls back.
- Optional: run **Uptime Kuma** on the same box to monitor `/healthz`.

## Local smoke test of the image

```bash
docker build -t isourceplus-frontend .
docker run --rm -p 10000:10000 \
  -e API_TARGET=https://app.isourceplus.net \
  isourceplus-frontend
curl http://localhost:10000/healthz   # → {"status":"ok"}
```

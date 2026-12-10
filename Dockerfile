# syntax=docker/dockerfile:1

# ---- build stage -----------------------------------------------------------
# Builds the Vite SPA (dist/). Coolify injects the app's environment variables
# into BOTH stages, so the VITE_* vars set in the Coolify UI are available to
# the Vite build below.
FROM node:22 AS build
WORKDIR /app

# .npmrc (legacy-peer-deps=true) must be present for npm ci to resolve React 19
# peer mismatches. Lockfile is committed, so npm ci gives reproducible builds.
COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .
RUN npm run build

# ---- runtime stage ---------------------------------------------------------
# Runs server.js: serves dist/, reverse-proxies /api and /ws to the backend,
# rewrites the HttpOnly auth cookies so they stay first-party on this origin.
# See server.js and render.yaml for the reasoning — auth breaks without it.
FROM node:22-slim AS runtime
ENV NODE_ENV=production \
    PORT=10000 \
    API_TARGET=https://app.isourceplus.net
WORKDIR /app

COPY package.json package-lock.json .npmrc ./
# Only the production dependencies (express, http-proxy-middleware, …) are
# needed at runtime. Keep the COPY order so layers cache between deploys.
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
COPY server.js proxy-ws-auth.js ./

EXPOSE 10000

# Non-root user (matches the official node image).
USER node

# Local health check; Coolify also polls /healthz from outside the container.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||10000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]

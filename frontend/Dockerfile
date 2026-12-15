# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Stage 1: build the static site with Node
# ---------------------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app

# Install dependencies first so this layer is cached until package*.json change
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# Optional build-time overrides for the public defaults in .env.
# Empty values are unset so they don't blank out the .env defaults.
ARG VITE_API_BASE_URL=""
ARG VITE_GTAG_ID=""
RUN [ -n "$VITE_API_BASE_URL" ] || unset VITE_API_BASE_URL; \
    [ -n "$VITE_GTAG_ID" ] || unset VITE_GTAG_ID; \
    npm run build && \
    find dist -name '*.map' -delete   # source maps stay out of the public image

# ---------------------------------------------------------------------------
# Stage 2: serve the build with Nginx (runs as a non-root user on port 8080)
# ---------------------------------------------------------------------------
FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8080/healthz || exit 1

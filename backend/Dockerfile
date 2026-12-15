# syntax=docker/dockerfile:1
FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

# Install production dependencies first so this layer is cached until package*.json change
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force

COPY migrations ./migrations
COPY src ./src

USER node
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:8000/api/v1/health || exit 1

# Apply pending database migrations, then start the API
CMD ["sh", "-c", "node_modules/.bin/node-pg-migrate up --migrations-dir migrations --migration-file-language sql && exec node src/server.js"]

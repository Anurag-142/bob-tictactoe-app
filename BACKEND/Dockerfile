# ─────────────────────────────────────────────────────────────────────────────
# Stage 1 — dependencies
#   Install only production packages so the final image carries no dev tooling.
# ─────────────────────────────────────────────────────────────────────────────
FROM node:22-alpine AS deps

WORKDIR /app

# Copy manifests first so this layer is cached until they change
COPY package.json package-lock.json ./

# better-sqlite3 requires a native build; python3 + make + gcc provide it
RUN apk add --no-cache python3 make g++ \
 && npm ci --omit=dev \
 && apk del python3 make g++

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2 — production image
# ─────────────────────────────────────────────────────────────────────────────
FROM node:22-alpine AS production

# Non-root user for defence-in-depth
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

# Copy production node_modules from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application source (no .env, no test files)
COPY server.js ./
COPY src/      ./src/
COPY db/       ./db/

# SQLite data directory — mounted as a PersistentVolume in Kubernetes
# Must be writable by appuser before we drop privileges
RUN mkdir -p /data && chown appuser:appgroup /data

USER appuser

EXPOSE 4000

# DB_PATH is injected at runtime via environment variable / K8s volume mount
ENV NODE_ENV=production \
    PORT=4000 \
    DB_PATH=/data/tictactoe.db

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:4000/ || exit 1

CMD ["node", "server.js"]

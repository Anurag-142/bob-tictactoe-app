# ─────────────────────────────────────────────────────────────────────────────
# Stage 1 — build
#   Install all dependencies (including devDeps) and produce the static bundle.
# ─────────────────────────────────────────────────────────────────────────────
FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# Copy source and build
COPY index.html        ./
COPY vite.config.js    ./
COPY public/           ./public/
COPY src/              ./src/

# Accept the backend URL at build time so it's baked into the Vite bundle.
# Override with --build-arg VITE_API_URL=https://api.example.com
ARG VITE_API_URL=http://localhost:4000/api
ARG VITE_SOCKET_URL=http://localhost:4000
ENV VITE_API_URL=$VITE_API_URL \
    VITE_SOCKET_URL=$VITE_SOCKET_URL

RUN npm run build

# ─────────────────────────────────────────────────────────────────────────────
# Stage 2 — serve with Nginx
# ─────────────────────────────────────────────────────────────────────────────
FROM nginx:1.27-alpine AS production

# Remove the default Nginx config and page
RUN rm /etc/nginx/conf.d/default.conf \
 && rm -rf /usr/share/nginx/html/*

# Copy our SPA-aware Nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy Vite build output
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost/ || exit 1

CMD ["nginx", "-g", "daemon off;"]

# ==========================================
# Stage 1: Build Angular Web App with Nx
# ==========================================
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

# Install build dependencies (copy prisma schema first for postinstall)
COPY package*.json ./
COPY apps/api/prisma ./apps/api/prisma
RUN npm ci

# Copy full monorepo source
COPY . .

# Build Angular Web App for production
ENV CI=true
RUN npx nx build web --configuration=production

# ==========================================
# Stage 2: Minimal Nginx Production Runtime
# ==========================================
FROM nginx:1.27-alpine AS runner

COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /usr/src/app/dist/apps/web/browser /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]


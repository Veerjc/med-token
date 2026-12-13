# ==========================================
# Stage 1: Build NestJS API with Nx
# ==========================================
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

# Install build dependencies (copy prisma schema first for postinstall)
COPY package*.json ./
COPY apps/api/prisma ./apps/api/prisma
RUN npm ci

# Copy full monorepo source
COPY . .

# Build NestJS API for production
ENV CI=true
RUN npx nx build api --configuration=production

# ==========================================
# Stage 2: Minimal Production Runtime
# ==========================================
FROM node:22-alpine AS runner

WORKDIR /usr/src/app

ENV NODE_ENV=production
ENV PORT=3000

# Prisma query engine requires openssl on Alpine
RUN apk add --no-cache openssl

# Copy generated production package manifests, bundle, and Prisma schema
COPY --from=builder /usr/src/app/dist/apps/api/package*.json ./
COPY --from=builder /usr/src/app/dist/apps/api/main.js ./
COPY --from=builder /usr/src/app/dist/apps/api/main.js.map ./
COPY --from=builder /usr/src/app/apps/api/prisma ./prisma

# Install production runtime dependencies and generate Prisma Client
RUN npm ci --omit=dev \
  && npx prisma generate --schema=./prisma/schema.prisma \
  && npm cache clean --force \
  && chown -R node:node /usr/src/app

# Use non-root user for healthcare security compliance
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api >/dev/null 2>&1 || exit 1

CMD ["node", "main.js"]


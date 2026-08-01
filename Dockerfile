# syntax=docker/dockerfile:1
#
# Imagen de producción de BARZUO.
# Un único servicio sirve la web pública, el CMS, el POS y las comandas, y
# expone Socket.IO en el mismo puerto HTTP (ver server.ts).

# ---------------------------------------------------------------------------
# 1. Dependencias
# ---------------------------------------------------------------------------
FROM node:22-alpine AS deps
# openssl es requerido por los binarios de Prisma en Alpine
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

COPY package.json package-lock.json* ./
COPY prisma ./prisma
RUN npm ci

# ---------------------------------------------------------------------------
# 2. Build
# ---------------------------------------------------------------------------
FROM node:22-alpine AS builder
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1
# El build no se conecta a la base de datos; este valor sólo satisface a Prisma.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build"
# Placeholder: en runtime se usa el AUTH_SECRET real inyectado por Coolify.
ENV AUTH_SECRET="build-time-placeholder-secret-not-used-at-runtime"

RUN npx prisma generate && npm run build

# ---------------------------------------------------------------------------
# 3. Runtime
# ---------------------------------------------------------------------------
FROM node:22-alpine AS runner
RUN apk add --no-cache libc6-compat openssl curl
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV UPLOAD_DIR=/app/data/uploads

# Usuario sin privilegios
RUN addgroup -g 1001 -S nodejs && adduser -u 1001 -S nextjs -G nodejs

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/next.config.mjs ./next.config.mjs
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

RUN chmod +x /usr/local/bin/docker-entrypoint.sh \
    && mkdir -p /app/data/uploads \
    && chown -R nextjs:nodejs /app/data

USER nextjs
EXPOSE 3000

# Coolify puede usar este health check o el endpoint /api/health directamente.
HEALTHCHECK --interval=30s --timeout=5s --start-period=180s --retries=3 \
  CMD curl -fsS http://127.0.0.1:3000/api/health || exit 1

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["npm", "run", "start"]

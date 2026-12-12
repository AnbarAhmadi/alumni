# Production image for Alumnest (ddd.md Deployment). Used by Coolify (Dockerfile build pack,
# Traefik in front) and by `docker compose up` for local development.
#
# Multi-stage: 1. deps (npm ci)  2. builder (prisma generate + next build, "standalone" output)
# 3. tools (only the Prisma CLI and the seed's packages, for the start-up tasks)  4. runner (small).
# No secret is ever copied in: .dockerignore leaves out .env, and every setting is read from the
# environment at runtime (APP_URL, DATABASE_URL, Google, Mailtrap, ADMIN_EMAIL, SEED_DEMO, PORT).

# 1. Install dependencies (exactly package-lock.json)
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# 2. Build the app: `npm run build` runs `prisma generate` (prebuild), then `next build`
FROM node:24-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build
# The project has no public/ folder yet; create an empty one so the COPY below always works.
RUN mkdir -p public

# 3. The start-up tools: the Prisma CLI (migrate deploy), Prisma Client with its PostgreSQL
#    adapter, and the seed's packages, at the exact versions of package-lock.json.
FROM node:24-alpine AS tools
WORKDIR /tools
COPY package-lock.json ./
RUN node -e "const p = require('./package-lock.json').packages; \
const names = ['prisma', '@prisma/client', '@prisma/adapter-pg', '@faker-js/faker', 'bcryptjs']; \
const dependencies = Object.fromEntries(names.map((n) => [n, p['node_modules/' + n].version])); \
require('fs').writeFileSync('package.json', JSON.stringify({ name: 'alumnest-start-tools', private: true, dependencies }));" \
 && rm package-lock.json \
 && npm install --omit=dev --no-audit --no-fund \
 && npm cache clean --force

# 4. Run: the standalone server, its static files and public/, plus the tools in /app/tools
FROM node:24-alpine AS runner
WORKDIR /app
LABEL org.opencontainers.image.title="Alumnest" \
      org.opencontainers.image.description="Stay connected after graduation"
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    CHECKPOINT_DISABLE=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# The node image already has a non-root "node" user. The app's files belong to it; the tools
# stay owned by root (read-only for the app). logs/ is the only folder the app writes to.
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=tools /tools/node_modules ./tools/node_modules
COPY --from=builder /app/prisma.config.ts ./tools/prisma.config.ts
COPY --from=builder /app/prisma ./tools/prisma
COPY --from=builder /app/generated ./tools/generated
COPY --from=builder /app/scripts/start-tasks.mts ./tools/scripts/start-tasks.mts
COPY --from=builder --chmod=755 /app/scripts/docker-start.sh ./docker-start.sh
RUN mkdir -p logs && chown node:node logs

USER node
EXPOSE 3000

# Healthy when /api/health answers 200 (the app runs and the database answers). PORT is read
# when the check runs, so another port also works. busybox wget is in the Alpine image.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -q -O /dev/null "http://127.0.0.1:${PORT:-3000}/api/health" || exit 1

# Migrations, the optional demo seed and ADMIN_EMAIL first, then `node server.js`
# (listens on 0.0.0.0:$PORT). See scripts/docker-start.sh.
CMD ["/app/docker-start.sh"]

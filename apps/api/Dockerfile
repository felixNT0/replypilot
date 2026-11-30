# syntax=docker/dockerfile:1
FROM node:20-alpine AS base
RUN corepack enable
WORKDIR /app

# Install dependencies (full workspace context needed for pnpm links)
FROM base AS deps
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --frozen-lockfile

# Build
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules 2>/dev/null || true
COPY package.json pnpm-workspace.yaml ./
COPY apps/api ./apps/api
COPY packages/shared ./packages/shared
RUN pnpm --filter @replypilot/api exec prisma validate \
 && pnpm --filter @replypilot/api prisma:generate \
 && pnpm --filter @replypilot/api build

# Production runner
FROM node:20-alpine AS runner
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S replypilot && adduser -S replypilot -G replypilot
COPY --from=build --chown=replypilot:replypilot /app/node_modules ./node_modules
COPY --from=build --chown=replypilot:replypilot /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=build --chown=replypilot:replypilot /app/apps/api/dist ./apps/api/dist
COPY --from=build --chown=replypilot:replypilot /app/apps/api/prisma ./apps/api/prisma
COPY --from=build --chown=replypilot:replypilot /app/packages/shared ./packages/shared
COPY --from=build --chown=replypilot:replypilot /app/package.json /app/pnpm-workspace.yaml ./
RUN mkdir -p /app/apps/api/uploads && chown -R replypilot:replypilot /app/apps/api/uploads
USER replypilot
EXPOSE 3002
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:${PORT:-3002}/health || exit 1
CMD ["node", "apps/api/dist/main.js"]

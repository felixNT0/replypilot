# syntax=docker/dockerfile:1
FROM node:20-alpine AS base
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN pnpm install --frozen-lockfile

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=deps /app/packages/shared/node_modules ./packages/shared/node_modules 2>/dev/null || true
COPY package.json pnpm-workspace.yaml ./
COPY apps/web ./apps/web
COPY packages/shared ./packages/shared
ARG NEXT_PUBLIC_API_URL=http://localhost:3002
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN pnpm --filter @replypilot/web build

FROM node:20-alpine AS runner
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S replypilot && adduser -S replypilot -G replypilot
COPY --from=build --chown=replypilot:replypilot /app/node_modules ./node_modules
COPY --from=build --chown=replypilot:replypilot /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=build --chown=replypilot:replypilot /app/apps/web/.next ./apps/web/.next
COPY --from=build --chown=replypilot:replypilot /app/apps/web/public ./apps/web/public
COPY --from=build --chown=replypilot:replypilot /app/apps/web/package.json ./apps/web/package.json
COPY --from=build --chown=replypilot:replypilot /app/apps/web/next.config.js ./apps/web/next.config.js
COPY --from=build --chown=replypilot:replypilot /app/package.json /app/pnpm-workspace.yaml ./
USER replypilot
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:${PORT:-3000}/ || exit 1
CMD ["pnpm", "--filter", "@replypilot/web", "start"]

ARG PAPERSNITCH_BUILD_TARGET=web

FROM node:24.18.0-bookworm-slim AS base
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0

FROM base AS workspace
RUN npm install -g pnpm@12.28.0
COPY . .
ENV HUSKY=0

FROM workspace AS build
RUN --mount=type=cache,target=/store pnpm install --store-dir=/store --frozen-lockfile --prod=false
RUN cp "$(pnpm exec bun -e 'console.log(process.execPath)')" /usr/local/bin/bun

FROM build AS client
RUN pnpm build:web

FROM workspace AS api-deps
RUN --mount=type=cache,target=/store pnpm --filter @papersnitch/api... install --store-dir=/store --prod --frozen-lockfile --ignore-scripts

FROM workspace AS worker-deps
RUN --mount=type=cache,target=/store pnpm --filter @papersnitch/worker... install --store-dir=/store --prod --frozen-lockfile --ignore-scripts

FROM workspace AS web-deps
RUN --mount=type=cache,target=/store pnpm --filter @papersnitch/web... install --store-dir=/store --prod --frozen-lockfile --ignore-scripts

FROM base AS backend
COPY --from=build /usr/local/bin/bun /usr/local/bin/bun
RUN apt-get update && apt-get install -y --no-install-recommends postgresql-client ca-certificates && rm -rf /var/lib/apt/lists/*

FROM backend AS api
COPY scripts/migrate.mjs scripts/migrate.mjs
COPY --from=api-deps /app/node_modules node_modules
COPY --from=api-deps /app/packages packages
COPY --from=api-deps /app/apps/api apps/api
USER node
EXPOSE 3000
CMD ["bun", "apps/api/src/main.ts"]

FROM backend AS worker
ENV WORKER_HEARTBEAT=/tmp/papersnitch-heartbeat
COPY --from=worker-deps /app/node_modules node_modules
COPY --from=worker-deps /app/packages packages
COPY --from=worker-deps /app/apps/worker apps/worker
USER node
HEALTHCHECK --interval=15s --timeout=5s --start-period=5m CMD ["node", "-e", "process.exit(Date.now()-require('node:fs').statSync(process.env.WORKER_HEARTBEAT).mtimeMs < 360000 ? 0 : 1)"]
CMD ["bun", "apps/worker/src/main.ts"]

FROM base AS web
COPY --from=web-deps /app/node_modules node_modules
COPY --from=web-deps /app/packages/contracts packages/contracts
COPY --from=web-deps /app/apps/web/node_modules apps/web/node_modules
COPY --from=web-deps /app/apps/web/serve.mjs apps/web/serve.mjs
COPY --from=web-deps /app/apps/web/request-limits.mjs apps/web/request-limits.mjs
COPY --from=client /app/apps/web/dist apps/web/dist
WORKDIR /app/apps/web
USER node
EXPOSE 3100
CMD ["node", "serve.mjs"]

FROM ${PAPERSNITCH_BUILD_TARGET} AS railway

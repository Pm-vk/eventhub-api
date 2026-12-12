FROM node:22-bookworm-slim AS base
WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*

FROM base AS build
COPY package.json package-lock.json ./
RUN PRISMA_SKIP_POSTINSTALL_GENERATE=true npm ci --include=dev

COPY prisma ./prisma
COPY src ./src
COPY tsconfig.json ./
RUN ./node_modules/.bin/prisma generate \
    && npm run build \
    && npm prune --omit=dev

FROM base AS runtime
ENV NODE_ENV=production
ENV PORT=10000

COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --chmod=755 docker-entrypoint.sh ./

USER node
EXPOSE $PORT

HEALTHCHECK --interval=30s --timeout=4s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + process.env.PORT + '/health', { signal: AbortSignal.timeout(2500) }).then(response => process.exit(response.ok ? 0 : 1), () => process.exit(1))"]

CMD ["./docker-entrypoint.sh"]

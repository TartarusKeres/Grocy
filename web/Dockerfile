# syntax=docker/dockerfile:1
# Owner WP: P7-03
# Production image of the Grocy web app (Next.js standalone output). Build context: web/, plus the
# named context `app-root` (the repo root) for version.json and changelog/ only. Run from web/:
#
#   docker build -t grocy-web --build-context app-root=.. .                                   # served at /
#   docker build -t grocy-web --build-context app-root=.. --build-arg GROCY_BASE_PATH=/grocy . # served at /grocy
#
# GROCY_BASE_PATH is inlined into the client bundles, so it is a build argument (ADR-009).
# docker-compose.yml passes the same context (`additional_contexts`).
# See docker/README.md for compose, backups and upgrades.

ARG NODE_IMAGE=node:26-bookworm-slim
ARG MONGO_IMAGE=mongo:8.3
ARG PNPM_VERSION=12.29.0

# --- base: Node 26 + pnpm ---------------------------------------------------
FROM ${NODE_IMAGE} AS base
ARG PNPM_VERSION
ENV NEXT_TELEMETRY_DISABLED=1 \
    PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH
RUN npm install --global --no-fund --no-audit "pnpm@${PNPM_VERSION}"
WORKDIR /app

# --- deps: install with the lockfile (native modules may need a compiler) ---
FROM base AS deps
RUN apt-get update \
 && apt-get install --yes --no-install-recommends python3 make g++ \
 && rm -rf /var/lib/apt/lists/*
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=grocy-pnpm-store,target=/pnpm/store \
    pnpm config set store-dir /pnpm/store \
 && pnpm install --frozen-lockfile

# --- build: next build (output: standalone) ---------------------------------
FROM base AS build
ARG GROCY_BASE_PATH=""
ENV GROCY_BASE_PATH=${GROCY_BASE_PATH} \
    NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# `next build`, not `pnpm run build`: its prebuild (gen:api) reads ../grocy.openapi.json, which is
# outside the build context; the generated src/generated/openapi.d.ts is committed.
RUN pnpm exec next build

# --- MongoDB database tools (mongodump/mongorestore for scripts/backup.ts) ---
FROM ${MONGO_IMAGE} AS mongo-tools

# --- runtime ----------------------------------------------------------------
FROM ${NODE_IMAGE} AS runtime
ARG GROCY_BASE_PATH=""
# libgssapi-krb5-2: runtime library of mongodump/mongorestore. tini: PID 1 (signals, zombies).
RUN apt-get update \
 && apt-get install --yes --no-install-recommends libgssapi-krb5-2 tini ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && mkdir -p /data/storage /data/backups \
 && chown -R node:node /data
COPY --from=mongo-tools /usr/bin/mongodump /usr/bin/mongorestore /usr/local/bin/

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=8080 \
    GROCY_BASE_PATH=${GROCY_BASE_PATH} \
    GROCY_DATAPATH=/data \
    GROCY_APP_ROOT=/app \
    GROCY_MONGODB_URI=mongodb://mongo:27017/grocy?replicaSet=rs0

WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --chown=node:node scripts/backup.ts ./scripts/backup.ts
# About page and /api/system/info read these from GROCY_APP_ROOT (FIX-004). Only these two paths
# come from the repo root: no legacy PHP, localization/ or grocy.openapi.json in the image.
COPY --from=app-root --chown=node:node version.json ./version.json
COPY --from=app-root --chown=node:node changelog ./changelog
COPY --chown=node:node docker/entrypoint.sh docker/healthcheck.mjs ./docker/
RUN chmod 0755 ./docker/entrypoint.sh \
 && ln -s /app/docker/entrypoint.sh /usr/local/bin/grocy

USER node
VOLUME ["/data"]
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD ["node", "/app/docker/healthcheck.mjs"]
ENTRYPOINT ["/usr/bin/tini", "--", "/app/docker/entrypoint.sh"]
CMD ["serve"]

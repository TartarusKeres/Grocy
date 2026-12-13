# P7-03 · Docker, compose & backups

| | |
|---|---|
| Phase | [7 – Data migration & operations](../phases/phase-7-data-migration-ops.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P1-01](P1-01-scaffold-web-next-js-typescript-tooling-ci.md), [P1-04](P1-04-mongodb-data-layer-core-connection-ids-transacti.md) |
| Unblocks | [GATE-BASE](GATE-BASE-human-go-no-go-base-version.md), [P7-04](P7-04-documentation-admin-developer.md), [P7-04a](P7-04a-deployment-guide-base.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Production-ready container setup matching how home-server users run Grocy.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No upgrade path from the PHP app and no `localization/` copy in the image. Backup/restore and updates of the new app stay.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/Dockerfile`
- `web/docker-compose.yml`
- `web/docker/**`
- `web/scripts/backup.ts`
- `web/.dockerignore` (adopted from nobody: Docker build context for web/Dockerfile (P7-03): excludes node_modules, .next, env files and tests)
- `web/scripts/backup.test.ts` (adopted from nobody: Unit tests of web/scripts/backup.ts (P7-03), next to the source per conventions)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P7-03
- `update.sh`
- `README.md (installation/update sections)`

## Tasks

- [x] Multi-stage Dockerfile (Next standalone output, non-root, `sharp`/argon2 native deps, `localization/` and spec copied in), healthcheck.
- [x] Compose: app + MongoDB single-node replica set (auto `rs.initiate`), volumes for `/data` and Mongo, env template, optional reverse-proxy labels example.
- [x] Backup/restore (`mongodump`/`mongorestore` + `data/storage`), retention like `update.sh` (60 days).
- [x] Upgrade procedure (pull image, startup runs Mongo-side migrations).

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] `docker compose up` on a clean host serves Grocy with login; import of a legacy data dir via documented command works inside the container.

## Handoff notes

**What exists** (all under `web/`; usage in `docker/README.md`)

| File | What it does |
|---|---|
| `Dockerfile` | Multi-stage, context `web/`: `deps` (pnpm 12 `install --frozen-lockfile`, compiler for native modules) → `build` (`next build`, build arg `GROCY_BASE_PATH`) → `runtime` (`node:26-bookworm-slim`, standalone `server.js` + `.next/static` + `public/`, user `node` uid 1000, port 8080, `tini`, `HEALTHCHECK`, `VOLUME /data`). Build args `NODE_IMAGE`, `MONGO_IMAGE`, `PNPM_VERSION`. mongodump/mongorestore copied from `mongo:8.3`. |
| `.dockerignore` (adopted) | Excludes node_modules, .next, env files and all tests (some tests read repo-root files). |
| `docker-compose.yml` | `mongo:8.3` single-node replica set `rs0` (healthcheck runs `rs.initiate` once, healthy on writable primary) + `grocy` (depends on healthy mongo, `user: ${GROCY_UID:-1000}:${GROCY_GID:-1000}`, `env_file: docker/.env` optional, data volume `${GROCY_DATA:-grocy-data}:/data`, port `${GROCY_PORT:-8080}`, commented Traefik labels). |
| `docker/entrypoint.sh` | Also `/usr/local/bin/grocy`. `serve` (default; checks /data, /data/storage, /data/backups are writable), `backup`, `list`, `prune`, `restore`, `help`; anything else is exec'd. |
| `docker/healthcheck.mjs` | GET `<basePath or />` without following redirects; unhealthy on ≥500 or timeout. |
| `docker/env.example` | Template for `docker/.env` (gitignored by `.env*`): `GROCY_<NAME>` settings. |
| `docker/README.md` | Install, variables, reverse proxy/sub-path, backups, upgrade. |
| `scripts/backup.ts` (+ `backup.test.ts`, adopted) | Plain Node 26 (type stripping, node: imports only). `backup [--keep-days N]` → `data/backups/backup_YYYY-MM-DD_HH-MM-SS.tgz` = `mongo.archive.gz` + `data/` (minus backups/), then prunes like `find -mtime +60`; `restore <file> --yes` (mongorestore `--drop`, replaces data dir except backups/); `list`; `prune`. Exports pure helpers (`backupFileName`, `expiredBackups`, `parseArgs`, `resolveBackupFile`, `main`). |

**Verified in Docker**: image builds; `docker compose up` → mongo healthy, app healthy, `/` → 307 `/stockoverview` (200), static assets 200; `GROCY_BASE_PATH=/grocy` build serves `/grocy/stockoverview`; backup → mutate DB and data dir → restore round trip restores both; prune deletes only >60-day files; unwritable bind mount fails with a chown hint. Image ≈126 MB compressed / 510 MB on disk.

**Decisions**: `docker-no-localization-no-spec-in-image`, `docker-login-acceptance-deferred`, `docker-backup-tooling`.

**Deviations**: no localization/ or spec in the image (ADR-011); legacy-data import criterion overridden by ADR-011; login not verifiable until P1-09/P5-01.

**Tips for dependants**
- The DB is created lazily on the first request that touches it; today nothing does, so a fresh stack has no `grocy` database until real pages/APIs land. The healthcheck only proves MongoDB once `/` reads the DB.
- **P8 / CI**: `docker build -t grocy-web web/` needs network for apt and npm. Sandbox builds behind a TLS proxy need a base image trusting its CA (`--build-arg NODE_IMAGE=...`).
- **P1-09**: if `/` starts requiring auth, keep it answering < 500 (redirect to login) so the healthcheck stays meaningful.
- New runtime files the server reads must be inside `web/` and copied by the Dockerfile (standalone output traces only imported modules).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-778d · Docker image (standalone, non-root, healthcheck), compose with auto-initiated Mongo replica set, backup/restore/prune script with 60-day retention, docker README; verified compose up, base-path build and backup round trip
- 2026-12-13 · agent-778d · Docker image (standalone, non-root, healthcheck), compose with auto-initiated Mongo replica set, backup/restore/prune script with 60-day retention, docker README; verified compose up, base-path build and backup round trip

# P7-04a · Deployment guide (base version)

| | |
|---|---|
| Phase | [7 – Data migration & operations](../phases/phase-7-data-migration-ops.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P7-03](P7-03-docker-compose-backups-upgrades.md) |
| Unblocks | [GATE-BASE](GATE-BASE-human-go-no-go-base-version.md), [P7-04b](P7-04b-documentation-admin-developer.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P7-04 (ADR-011) |

## Goal

One page that gets the base version running on a home server.

## Owns (exclusive write scope)

- `web/docs/deploy.md`
- `web/Dockerfile` (adopted from P7-03: Docker build broke after FIX-002 added prebuild gen:api (reads ../grocy.openapi.json, outside the build context); build stage runs next build directly, generated types are committed)
- `web/docker/healthcheck.mjs` (adopted from P7-03: With reverse-proxy auth every request without the auth header answers 500, so the container never became healthy (Traefik then drops it); found while verifying the deploy guide)

## Read first

- `mp brief P7-04a` (includes PROTOCOL rules, dependency handoffs and notes)
- [P7-03](P7-03-docker-compose-backups-upgrades.md) handoff notes

## Tasks

- [x] Install with Docker compose (app + MongoDB replica set), first-user setup, configuration via env variables (generated list from P1-03 types), reverse-proxy auth, backup/restore, updating. ≤ 200 lines.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] A fresh install following only this page works (verified by running the steps).

## Notes & pitfalls

## Handoff notes

**What exists**
- `web/docs/deploy.md` (~170 lines): Docker Compose install, first sign-in, configuration (GROCY_<NAME> env, precedence, table of every non-dropped setting from `DEFAULT_SETTINGS` in `src/server/config/defaults.ts`), authentication and reverse proxy, backup/restore incl. cron, updating/rollback, troubleshooting.
- Verified on a fresh `docker compose down -v` → `up`: both services healthy, `/` → 307 `/stockoverview`; reverse-proxy auth (`GROCY_AUTH_CLASS=reverse-proxy`, header `Remote-User`) → 500 without header, 200 with it and the user is created; `GROCY_DISABLE_AUTH=true` → 200; invalid `GROCY_CURRENCY` → logged InvalidConfigError; backup → delete users → restore round trip; the cron backup line (`exec -T`).

**Adopted from P7-03 (done) and fixed**
- `web/Dockerfile`: build stage runs `pnpm exec next build`. FIX-002's `prebuild` (gen:api) reads `../grocy.openapi.json`, outside the build context, so `docker build` failed on nextjs-migration.
- `web/docker/healthcheck.mjs`: under reverse-proxy auth every request without the header answers 500, so the container was never healthy (Traefik drops such containers). It now reads `GROCY_AUTH_CLASS` from the env and accepts any HTTP answer in that mode.

**Decisions**: `healthcheck-reverse-proxy-auth`, `docker-build-skips-gen-api`, `deploy-guide-first-signin`.

**Deviations**
- First sign-in (admin/admin, login page) cannot work yet: a fresh DB has no users (P2-21) and `/login` is a stub (P5-01). Section 2 states the target and points to reverse-proxy auth or DISABLE_AUTH meanwhile. Notes sent to P2-21 and P5-01 to verify and update that section.

**Tips for dependants**
- Sandbox Docker builds: start `dockerd`, build a Node base image that trusts `~/.ccr/ca-bundle.crt` and uses https apt sources, then `docker build --network host --build-arg NODE_IMAGE=<it> --build-arg HTTPS_PROXY=... -t grocy-web:latest web/`, then `docker compose up -d` without `--build`.
- A public health route (system API) should replace the reverse-proxy special case in the healthcheck.
- Keep `deploy.md` and `docker/README.md` consistent when changing compose variables.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-98d2 · Deployment guide web/docs/deploy.md, verified on a fresh compose install; fixed Docker build (skip prebuild gen:api) and reverse-proxy healthcheck

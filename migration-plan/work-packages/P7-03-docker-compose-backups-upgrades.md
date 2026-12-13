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

- [ ] Multi-stage Dockerfile (Next standalone output, non-root, `sharp`/argon2 native deps, `localization/` and spec copied in), healthcheck.
- [ ] Compose: app + MongoDB single-node replica set (auto `rs.initiate`), volumes for `/data` and Mongo, env template, optional reverse-proxy labels example.
- [ ] Backup/restore (`mongodump`/`mongorestore` + `data/storage`), retention like `update.sh` (60 days).
- [ ] Upgrade procedure (pull image, startup runs Mongo-side migrations).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] `docker compose up` on a clean host serves Grocy with login; import of a legacy data dir via documented command works inside the container.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

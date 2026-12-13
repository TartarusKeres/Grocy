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

- [ ] Install with Docker compose (app + MongoDB replica set), first-user setup, configuration via env variables (generated list from P1-03 types), reverse-proxy auth, backup/restore, updating. ≤ 200 lines.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] A fresh install following only this page works (verified by running the steps).

## Notes & pitfalls

## Handoff notes

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

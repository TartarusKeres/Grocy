# P7-04b · Documentation (admin & developer)

| | |
|---|---|
| Phase | [7 – Data migration & operations](../phases/phase-7-data-migration-ops.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | C |
| Depends on | [P7-04a](P7-04a-deployment-guide-base.md), [P2-17](P2-17-external-barcode-lookup-plugins.md) |
| Unblocks | [GATE-2](GATE-2-human-go-no-go-for-cutover.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P7-04 (ADR-011) |

## Goal

Admin and developer documentation for the full app.

## Owns (exclusive write scope)

- `web/docs/admin/**`
- `web/docs/developer/**`
- `web/docs/README.md`

## Read first

- `mp brief P7-04b` (includes PROTOCOL rules, dependency handoffs and notes)
- [P7-04](P7-04-documentation-admin-developer.md) (parent)
- [P7-04a](P7-04a-deployment-guide-base.md) handoff notes

## Tasks

- [x] Configuration reference, auth modes, barcode lookup plugin authoring guide (P2-17), developer guide (repo layout, `mp`, tests).

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Docs index links every page; no references to dropped features.

## Notes & pitfalls

## Handoff notes

**What exists** (all under `web/docs/`, index `README.md` links every page incl. P7-04a's `deploy.md`)
- `admin/configuration.md`: precedence (settingoverrides > env > config.json > defaults), value parsing, every non-dropped setting from `DEFAULT_SETTINGS`, environment-only variables (`GROCY_MONGODB_URI`, `GROCY_DATAPATH`, `GROCY_BASE_PATH`, `GROCY_LOG_LEVEL`, `GROCY_LOG_QUERIES`, `PORT`, `TZ`, test-only vars), data directory layout.
- `admin/authentication.md`: login form (admin/admin, cookies, sessions page), reverse proxy (header examples, port exposure warning, legacy class names), no auth, lockout recovery, permission tree.
- `admin/barcode-lookup-plugins.md`: choosing a plugin, authoring guide with full example, context, validation, security, PHP porting table. Complements the code README in `src/server/plugins/barcode-lookup/`.
- `admin/install-without-docker.md`: standalone Node build, run, systemd unit, backups via `node scripts/backup.ts`. Verified: built, ran `.next/standalone/server.js` against a local replica set; `/` → 307, reverse-proxy auth created a user, `/api/system/info` 200 with `GROCY_APP_ROOT` set.
- `developer/README.md` (architecture, cross-cutting modules, layout, conventions, common tasks), `developer/testing.md` (test kinds, fixtures, parity helpers, API route test pattern, Playwright), `developer/migration-workflow.md` (mp loop, commands, pitfalls).

**Decisions**: `p7-04b-docs-describe-target`.

**Gaps found**
- Standalone builds (Docker and bare Node) resolve the app root wrong: `/api/system/info` and the About page fail with ENOENT `version.json` unless `GROCY_APP_ROOT` is set; the Docker image does not contain `version.json`/`changelog/` at all. Note sent to P5-01 (`docker-image-lacks-version-json`).
- Login page (P5-01) and the external lookup endpoint (P3-06) are still stubs; the docs name them.

**Tips for dependants**
- When adding or renaming a setting or env variable, update `admin/configuration.md` (and `deploy.md` section 3 table).
- P5-01: once login works, check `admin/authentication.md` "Login form" and drop its "Until the login page is finished" paragraph.
- P8-06 (cutover): developer docs reference `oracle/`, `mp` and the legacy PHP; revise them when those are removed.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-38fc · Admin docs (configuration, authentication, barcode plugins, install without Docker) and developer docs (guide, testing, mp workflow); bare-Node install verified; note to P5-01 on version.json

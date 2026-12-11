# GATE-2 · Human go/no-go for cutover

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | S (< half a session) |
| Depends on | [P8-01](P8-01-full-api-compatibility-verification.md), [P8-02](P8-02-cross-domain-e2e-journeys.md), [P8-03](P8-03-performance-large-datasets.md), [P8-04](P8-04-security-review-permission-coverage.md), [P8-05](P8-05-ux-accessibility-responsive-review.md), [P6-01](P6-01-client-runtime-behaviours-web-manifest.md), [P6-02](P6-02-ldap-authentication-provider.md), [P6-03](P6-03-demo-mode-demo-data-generator.md), [P7-01](P7-01-sqlite-mongodb-importer.md), [P7-02](P7-02-config-php-conversion-settings-compatibility.md), [P7-03](P7-03-docker-compose-backups-upgrades.md), [P7-04](P7-04-documentation-admin-developer.md) |
| Unblocks | [P8-06](P8-06-cutover-remove-php-relocate-shared-assets-finali.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

> **Human gate.** Agents never claim this row; the human orchestrator sets it to `done`.

## Goal

Human decides whether the PHP app can be removed.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- (none)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to GATE-2
- `migration-plan/reports/*`

## Tasks

- [ ] Review reports and open FIX WPs.
- [ ] Set STATUS row to done.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] STATUS row `done` set by the human.

## Notes & pitfalls

- Agents never claim GATE rows.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

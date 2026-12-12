# P7-04b · Documentation (admin & developer)

| | |
|---|---|
| Phase | [7 – Data migration & operations](../phases/phase-7-data-migration-ops.md) |
| Size | S |
| Model | haiku |
| Effort | medium |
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

- [ ] Configuration reference, auth modes, barcode lookup plugin authoring guide (P2-17), developer guide (repo layout, `mp`, tests).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Docs index links every page; no references to dropped features.

## Notes & pitfalls

## Handoff notes

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

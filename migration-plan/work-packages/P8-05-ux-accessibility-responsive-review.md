# P8-05 · UX, accessibility & responsive review

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | C |
| Depends on | all P5 |
| Unblocks | [GATE-2](GATE-2-human-go-no-go-for-cutover.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Consistent, accessible UI (the human's weakest area - be thorough).

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No locale or RTL checks.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `migration-plan/reports/ux-review.md`
- `web/tests/e2e/a11y.spec.ts` (adopted from nobody: P8-05 accessibility regression scan for every page)

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P8-05
- `migration-plan/architecture/ui-guidelines.md`
- `oracle/ui-capture/**`

## Tasks

- [ ] Walk every page on desktop/tablet/phone against ui-guidelines.md; axe-core scan per page; keyboard-only and scanner-only flows; dark mode; translations overflow (de, ru).
- [ ] File FIX WPs for issues, prioritised.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] No critical a11y violations; report lists every page.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

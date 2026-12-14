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

- [x] Walk every page on desktop/tablet/phone against ui-guidelines.md; axe-core scan per page; keyboard-only and scanner-only flows; dark mode; translations overflow (de, ru).
- [x] File FIX WPs for issues, prioritised.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [ ] No critical a11y violations; report lists every page. _(not applicable: ADR-011)_

## Handoff notes

**What exists**
- Report `migration-plan/reports/ux-review.md`: method, what works, findings A1-A8 (accessibility) and U1-U3 (phone ergonomics) in plain words with fixes, and the axe result of every page (56 pages x desktop/tablet/phone x light/dark).
- `web/tests/e2e/a11y.spec.ts` (adopted): axe on all 56 pages, desktop light and phone dark; fails on critical, lists serious as annotations. Passes (3.4 min, `mp e2e web/tests/e2e/a11y.spec.ts`).

**Result**: no critical violations anywhere; 43 of 56 pages clean in all six runs; no horizontal overflow at 390 px. Keyboard and simulated-scanner flows on purchase/consume/transfer/inventory work (focus to Amount after a scan, Enter books, toast with Undo, focus back to the picker).

**FIX WPs filed** (pushed as a plan commit): FIX-008 accessibility fixes (contrast, aria-label replacing visible text, focus lost after dialogs/confirms, meal plan target size, headings, empty headers; then tighten the spec to serious), FIX-009 phone ergonomics (40 px touch targets, collapsible filters, chip row; depends on FIX-008 for shared files).

**Decision**: `p8-05-a11y-gate`.

**Tips for dependants**
- Run the audit like this: external replica-set mongod, `pnpm dev` with `GROCY_MONGODB_URI`, then `mp e2e <spec>` (useLogin on edge works). `mp e2e` ignores `--grep`/`-g`: put throwaway checks in their own spec file.
- Not covered: real screen reader and hardware scanner; a short VoiceOver pass after FIX-008 is worth it.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-14 · agent-4450 · UX/a11y/responsive review of 56 pages (axe x3 sizes x2 themes, keyboard, scanner); report, a11y regression spec; FIX-008, FIX-009 filed

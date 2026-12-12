# Grocy → Next.js + TypeScript migration plan

This directory is the plan, the task board and the shared memory for moving Grocy from PHP (Slim 4, Blade, LessQL/SQLite, jQuery) to a **Next.js + TypeScript** web app on **MongoDB/Mongoose**. Several AI agents work through it in parallel, in small work packages (WPs). Each WP owns its files exclusively, so no two agents ever do the same work or edit the same file.

> **New here?** If you are an agent, follow the repo-root `CLAUDE.md` (auto-loaded) and start with `node migration-plan/tools/mp ready`. If you are the human orchestrator, read the "For the human" section below.
>
> **Scope and order changed in [ADR-011](decisions/ADR-011-scope-reduction.md):** English only, several features dropped, no third-party API compatibility, fresh installs only, and work ordered by [release](RELEASES.md) so a base version works first.

## Project settings

The human may change these. Agents must follow the current values.

| Setting | Value | Meaning |
|---|---|---|
| Integration branch | `nextjs-migration` | Holds the plan, the status board and all merged work. Create it from the commit that adds this directory. |
| Merge mode | `direct` | `direct`: an agent merges its own WP branch into the integration branch once all checks pass. `pr`: the agent opens a PR, sets status `review`, and the human merges. |
| WP branch pattern | `wp/<WP-ID>-<short-slug>` | One branch per WP, cut from the integration branch. |
| Max WPs per agent at once | 1 | An agent holds at most one `in-progress` WP. |
| Stale claim after | 24 h without a STATUS update | Only the human may reassign a stale claim. |

## Fixed decisions (summary)

| Topic | Decision | ADR |
|---|---|---|
| Stack | Next.js (App Router, latest stable), React, TypeScript strict, pnpm, Node LTS, Vitest, Playwright | [ADR-001](decisions/ADR-001-target-stack.md) |
| Database | MongoDB (single-node replica set) + Mongoose. Collections mirror the legacy tables 1:1, with integer ids | [ADR-002](decisions/ADR-002-mongodb-mongoose.md) |
| API | `/api/*` serves the new UI only; legacy paths and shapes kept where free, tested with integration tests. Business-logic parity is still proven against the PHP fixtures | [ADR-003](decisions/ADR-003-api-compatibility.md), [ADR-011](decisions/ADR-011-scope-reduction.md) |
| SQL logic | 45 views become TypeScript *read models*; 58 triggers become TypeScript *hooks*, one file each | [ADR-004](decisions/ADR-004-views-and-triggers.md) |
| UI | Tailwind CSS + shadcn/ui, TanStack Table/Query, react-hook-form + zod, FullCalendar | [ADR-005](decisions/ADR-005-ui-stack.md) |
| Repo layout | New app in `web/` next to the PHP code; the PHP code is removed at cutover | [ADR-006](decisions/ADR-006-repo-layout-and-coexistence.md) |
| Auth | Session cookies (access + remember-me), reverse-proxy auth, `DISABLE_AUTH`; argon2id. No API keys, no LDAP | [ADR-007](decisions/ADR-007-authentication.md), [ADR-011](decisions/ADR-011-scope-reduction.md) |
| i18n | English only | [ADR-011](decisions/ADR-011-scope-reduction.md) (supersedes ADR-008) |
| Config | Same setting names, defaults and override precedence as `config-dist.php` | [ADR-009](decisions/ADR-009-configuration.md) |
| Data flow | Server Components read through services. The client writes through the public `/api` | [ADR-010](decisions/ADR-010-read-write-paths.md) |
| Scope | Base version first, then upgrade releases; dropped features listed in ADR-011 | [ADR-011](decisions/ADR-011-scope-reduction.md), [RELEASES.md](RELEASES.md) |
| Sizing | Every WP has a Model and Effort; agents claim only matching WPs | [PROTOCOL 4a](PROTOCOL.md) |

## Map of this directory

| Path | What it is | Who edits it |
|---|---|---|
| [README.md](README.md) | This index, project settings, phase overview | human |
| [AGENT_PROMPT.md](AGENT_PROMPT.md) | Prompt for each new agent session (`mp launch <ID>` prints a targeted one) | human |
| [RELEASES.md](RELEASES.md) | Delivery order: base version, upgrades B1–B5, hardening C | human (tables generated) |
| [tools/](tools/mp) | `mp`: picking, claiming, briefs, targeted extraction, checks, merging, graph generation, lint | human |
| `../CLAUDE.md` | Short agent rules, auto-loaded by Claude Code | human |
| [PROTOCOL.md](PROTOCOL.md) | Rules for claiming, ownership, git, Definition of Done and plan changes | human |
| [STATUS.md](STATUS.md) | **Live board and source of truth.** One row per WP: size, model, effort, release, dependencies, status, owner, branch, date | each agent, own row only, through `mp` |
| [phases/](phases/README.md) | One file per phase: goal, entry/exit criteria, WP list, dependency graph | rarely (plan changes) |
| [work-packages/](work-packages/README.md) | One file per WP: scope, owned paths, tasks, acceptance criteria, handoff notes, work log | the WP owner only |
| [decisions/](decisions/README.md) | Architecture Decision Records (ADRs) | new ADRs: anyone. Accepting one: human |
| [architecture/](architecture/overview.md) | Target architecture, directory layout and ownership map, conventions, data model, UI guidelines | corrections via PROTOCOL section 8 |
| [reference/](reference/README.md) | Generated inventories of the legacy app: tables, views, triggers, API, UI routes, services, settings, plus the full legacy schema | corrections via PROTOCOL section 8 |
| [notes/](notes/README.md) | Messages between WPs and to the human, one file per message; `DIGEST.md` condenses the ALL notes | anyone (create); the recipient resolves |
| [reports/](reports/README.md) | Verification reports written in Phase 8 | owning Phase 8 WP |

## Phases and releases at a glance

Phases group WPs by kind of work. **Releases decide the order** ([RELEASES.md](RELEASES.md)): `base` → `B1` files & pictures → `B2` recipes & meal plan → `B3` chores → `B4` barcode extras → `B5` runtime behaviours → `C` hardening & cutover. Only dependencies decide when a WP can start; `mp ready` ranks by release first. Counts, critical path and waves are generated by `mp graph` into [phases/README.md](phases/README.md) and [RELEASES.md](RELEASES.md).

| # | Phase | Purpose |
|---|---|---|
| 0 | [Legacy oracle](phases/phase-0-legacy-oracle.md) | Runnable, deterministic PHP app, fixtures, contract harness, UI capture |
| 1 | [Foundation](phases/phase-1-foundation.md) | Scaffold, contracts and stubs, config, DB layer, models, query engine, API framework, auth, strings, API client, test infra, shell |
| 2 | [Domain core](phases/phase-2-domain-core.md) | Read models, hooks and services per domain (plus the merged small APIs) |
| 3 | [REST API](phases/phase-3-rest-api.md) | Remaining API routes for the new UI |
| 4 | [Shared UI](phases/phase-4-shared-ui.md) | Data table, forms, pickers, cards, templates |
| 5 | [UI pages](phases/phase-5-ui-pages.md) | The legacy pages that stay in scope |
| 6 | [Cross-cutting](phases/phase-6-cross-cutting.md) | Runtime behaviours |
| 7 | [Operations](phases/phase-7-data-migration-ops.md) | Docker, backups, docs |
| 8 | [Verification & cutover](phases/phase-8-verification-cutover.md) | E2E, security, performance, UX, GATE-BASE, GATE-2, PHP removal |

## Legacy facts that shape the plan

- About 11.7k lines of PHP. The heaviest file is `services/StockService.php` (1.9k lines).
- **Much of the business logic lives in SQLite**: 45 views (some recursive; `quantity_unit_conversions_resolved` alone is about 215 lines) and 58 triggers (cascades, integrity rules, cache maintenance). Moving to MongoDB means porting all of it. Phase 2 does that, and the fixture snapshots verify it.
- 89 API operations are used by third-party clients (Home Assistant, mobile apps, Barcode Buddy). They must keep working, so the contract tests compare against the real PHP app.
- 76 Blade views and about 18k lines of jQuery, DataTables and FullCalendar make up the frontend.
- The UI is translated into 33 locales through gettext `.po` files, managed in Transifex.
- The legacy app has no test suite. The oracle (Phase 0) stands in for one.

## For the human

1. Accept or reject [ADR-011](decisions/ADR-011-scope-reduction.md), then review **GATE-1** (contracts, stubs and ADRs; dropped scope does not need review).
2. Start agents per WP: `node migration-plan/tools/mp ready --all` shows what is ready, `mp launch <ID>` prints the exact model, effort and prompt (CLI: `claude --model … --effort …`; cloud: `create_session` with model and effort).
3. Your duties:
   - GATE-1 now; **GATE-BASE** when the base version runs on your server; GATE-2 before PHP removal.
   - Answer `notes/HUMAN__*.md` (including escalation notes from `mp release --escalate`).
   - Reassign stale claims (`mp status --status in-progress`).
   - Accept or reject Proposed ADRs.
4. Progress: `mp status --release base`, [RELEASES.md](RELEASES.md), `notes/`. CI runs `mp lint` and the `mp` tests on every plan change.

## Plan maintenance

The plan is meant to change as work moves forward. How it changes is defined in [PROTOCOL.md](PROTOCOL.md) section 8: splitting WPs, adding discovered work, `FIX-NNN` packages, correcting the inventories and proposing ADRs. The plan's history is the git history of `migration-plan/`; plan-only commits use the prefix `plan:`. After any change to sizes, dependencies or WPs, run `mp graph` and `mp lint`.

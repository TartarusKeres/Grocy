# ADR-011: Scope reduction, base version first, sized work packages

- Status: Accepted
- Date: 2026-12-12
- Supersedes: ADR-008 (localization). Amends: ADR-003 (API compatibility), ADR-007 (authentication), the "Scope: full feature parity for v1" row of the README.

## Context

The plan targeted full feature parity, byte-compatible third-party API behaviour, all 33 locales and in-place upgrades of existing installs, delivered phase by phase. Nothing would be usable until almost every WP was done, every agent session started by reading ~45k tokens of plan files, and every WP ran on whatever model the session had.

The owner of this migration runs Grocy for their own household on a home server. They confirmed that they:

- need English only;
- do not use batteries, tasks, equipment, the calendar/iCal feed, LDAP, label or thermal printing, demo mode, or userfields/user entities;
- use no third-party API clients (Home Assistant, Barcode Buddy, mobile apps);
- will start with fresh data instead of importing the existing SQLite database.

## Decision

1. **Dropped features.** The features above are removed from the plan. Their WPs are `abandoned` in STATUS.md (P2-02, P2-14, P2-15, P2-16, P2-20, P3-10, P3-12, P3-13, P4-08, P5-03, P5-17, P5-18, P5-19, P5-20, P6-02, P6-03, P7-01, P7-02, P8-01). Their feature flags are forced off, navigation hides them, and their stubs stay with a dropped marker (`// Dropped by ADR-011`) instead of being deleted, so contracts and GATE-1 stay valid and the features can return later through ADD WPs.
2. **English only (supersedes ADR-008).** No `.po` loading, locale resolution, Plural-Forms or Transifex workflow. User-visible strings are plain English (the legacy English wording where one exists). If the frozen contracts define `t()`/`__t()`/`__n()`, they are English pass-throughs.
3. **The API serves the new UI only (amends ADR-003).** `/api/*` keeps the legacy paths and shapes where convenient (the stubs and the typed client already follow `grocy.openapi.json`), but byte-compatibility, legacy error bodies, CORS, API keys, the OpenAPI endpoint and the golden-file contract tests are dropped. API WPs prove behaviour with integration tests against Next.js. **Business-logic parity stays mandatory:** read models and hooks are still verified against the fixture snapshots and the SQLite oracle.
4. **Authentication (amends ADR-007).** Session cookies (access + remember-me), the `default` and `reverse-proxy` providers and `DISABLE_AUTH` stay. API keys, LDAP and compatibility with legacy tokens and `$2y$` hashes are dropped (fresh installs; argon2id only).
5. **Fresh installs only.** No SQLite importer, no config.php conversion, no upgrade path from the PHP app.
6. **Releases.** Work is ordered by release (`base`, `B1`…`B5`, `C`) in [RELEASES.md](../RELEASES.md). The base version ends with a new human gate, GATE-BASE.
7. **Merges and splits.** P3-01, P3-03, P3-07 and P3-11 are merged into P2-21, P2-01, P2-09 and P2-18. P0-04, P2-19, P7-04, P8-02 and P8-04 are split into base and later parts. P4-09 (charts & rich text) moves into the base version because the product card, product form and spendings report need it.
8. **Sized WPs.** Every WP carries a Model (haiku/sonnet/opus) and Effort (low/medium/high/xhigh). `mp claim` refuses a session whose model or effort does not match; escalation moves a WP one tier up (PROTOCOL 4a). _Superseded 2026-12-13 (human decision): one agent tier, `opus/xhigh`, for every remaining WP; no tier matching or escalation. See README "Agent tier" and PROTOCOL 4a._
9. **Tooling.** `migration-plan/tools/mp` replaces whole-file reading of the plan and the legacy sources (`mp brief`, `mp sql`, `mp php`, `mp ref`, `mp section`) and performs the git steps of the protocol. A Claude Code hook blocks whole-file reads of the largest files.

Not changed: integer ids that mirror legacy tables (ADR-002) and writes through `/api` (ADR-010); both are frozen in the P1-02 contracts.

## Consequences

- About 20 WPs fewer; a working base version after about 48 agent sessions instead of the ~91 needed for anything usable before.
- Home Assistant and other external clients will not work against the new app. Re-adding compatibility later means restoring P3-12 and P8-01 as ADD WPs and adding golden-file scenarios.
- The existing database cannot be migrated; the household re-enters its data.
- P0-03 (contract harness) is done but no longer used by the plan; it stays available for spot checks.

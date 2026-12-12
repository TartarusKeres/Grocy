# P1-03 · Configuration, feature flags, clock & logging

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | M |
| Model | sonnet |
| Effort | medium |
| Release | base |
| Depends on | [P1-02](P1-02-shared-contracts-registries-full-stub-skeleton.md) |
| Unblocks | [P1-04](P1-04-mongodb-data-layer-core-connection-ids-transacti.md), [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-13](P1-13-design-system-application-shell.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

A typed, validated configuration object with the same keys, defaults and precedence as the legacy `Setting()` system.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Settings of dropped features (LDAP_*, LABEL_PRINTER_*, TPRINTER_*, CALENDAR_*, demo/prerelease modes) are not implemented.
- Feature flags `BATTERIES`, `TASKS`, `EQUIPMENT`, `CALENDAR`, `LABEL_PRINTER`, `THERMAL_PRINTER` are forced `false` and cannot be overridden.
- `DEFAULT_LOCALE` is fixed to `en`. Validation messages only need to be clear English, not identical to legacy.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/config/**`
- `web/src/server/clock.ts`
- `web/src/server/log.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-03
- `config-dist.php`
- `helpers/extensions.php (Setting, DefaultUserSetting, ExternalSettingValue)`
- `helpers/ConfigurationValidator.php`
- `helpers/PrerequisiteChecker.php`
- `public/index.php`
- `migration-plan/reference/config-settings.md`
- `migration-plan/decisions/ADR-009-configuration.md`

## Tasks

- [ ] Typed `Config` with every setting from reference/config-settings.md; defaults identical to `config-dist.php`.
- [ ] Precedence (highest first): `data/settingoverrides/<NAME>.txt`, env `GROCY_<NAME>`, `data/config.json`, defaults. Value parsing identical to `ExternalSettingValue` (bool/int/array handling).
- [ ] `GROCY_DATAPATH` resolution (default `<repo>/data` during migration, `/data` in Docker), creation of `storage/`, writability check (port of PrerequisiteChecker, minus PHP-extension checks; add MongoDB replica-set check hook).
- [ ] Default user settings table (`DefaultUserSetting` list) exported for P2-01.
- [ ] Validation port of `ConfigurationValidator` (fail fast with the same messages).
- [ ] Feature flags helper `isFeatureEnabled("STOCK_PRICE_TRACKING")` usable on server and serialisable to the client.
- [ ] `clock.ts`: `now()`, `today()`, local datetime string helpers in the legacy format `YYYY-MM-DD HH:mm:ss`; overridable via `GROCY_FAKE_NOW` for tests/oracle parity. **All server code must use this instead of `new Date()`.**
- [ ] `log.ts`: structured logger (pino or console wrapper) with dev-mode SQL/query logging switch.

## Out of scope

- config.php conversion (P7-02)

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Unit tests for precedence and value parsing incl. arrays (`DEFAULT_PERMISSIONS`, `LABEL_PRINTER_PARAMS`).
- [ ] Setting `GROCY_FAKE_NOW` freezes every server timestamp.

## Notes & pitfalls

- `BASE_PATH`/`BASE_URL` are build-time concerns in Next.js; see ADR-009.
- `DISABLE_URL_REWRITING` has no meaning anymore; accept and ignore with a startup warning.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

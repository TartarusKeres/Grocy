# System info/time/config: field mapping and legacy quirks

- To: HUMAN
- From: P2-21 (agent-267a)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
/api/system/info keeps its field names (ADR-003 row 2): php_version = Node.js version (process.versions.node), sqlite_version = MongoDB server version (buildInfo), db_version = 261 (LEGACY_DB_VERSION, the newest legacy migration the data model mirrors; there is no legacy migrations table any more), os = os.type/release/version/machine like php_uname s r v m, client = request User-Agent or "unknown".
/api/system/time: time_local_sqlite3 equals time_local (SQLite datetime('now', offset, 'localtime') is the same instant in server local time); timezone is the Node process time zone (Intl). offset is validated like FILTER_VALIDATE_INT (no leading zeros, optional sign, whitespace trimmed) with the legacy 400 message.
/api/system/config: all settings in config-dist order minus the legacy-unset REVERSE_PROXY_AUTH_* and LDAP_* settings, then LOCALE (request locale) and EXTERNALLY_MANAGED_AUTHENTICATION=true only for the reverse-proxy provider. Raw setting values are returned unchanged.
version.json and changelog/ are read from the repo root (GROCY_APP_ROOT overrides; default cwd/..). The Docker image (P7-03) must ship both next to web/ or set GROCY_APP_ROOT.
Dropped by ADR-011 (stubs kept with the marker): /api/openapi/specification, /api/system/localization-strings, /api/system/log-missing-localization.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

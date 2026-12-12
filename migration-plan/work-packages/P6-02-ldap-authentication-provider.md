# P6-02 · LDAP authentication provider

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** LDAP is dropped. Do not claim. Its stubs keep the dropped marker.

| | |
|---|---|
| Phase | [6 – Cross-cutting features](../phases/phase-6-cross-cutting.md) |
| Size | S |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

LDAP login with auto user creation.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/auth/providers/ldap/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P6-02
- `middleware/Auth/LdapAuthMiddleware.php`
- `config-dist.php (LDAP_*)`

## Tasks

- [ ] `ldapts` bind with service account, user search with `LDAP_USER_FILTER` and `LDAP_UID_ATTR`, user bind, create/update local user (first/last name) like legacy.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Integration test against an LDAP test container or a mocked client.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

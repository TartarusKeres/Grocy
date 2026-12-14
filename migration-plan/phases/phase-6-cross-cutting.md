# Phase 6 – Cross-cutting features

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Client runtime behaviours (auto reload on DB change, wake lock, sounds, clock, custom CSS/JS, manifest), LDAP authentication and demo mode / demo data.

## Entry criteria

See each WP.

## Exit criteria

Feature parity for every item in reference/config-settings.md and reference/user-settings.md.

## Work packages

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
| WP | Title | Size | Model | Effort | Release | Status | Depends on |
|---|---|---|---|---|---|---|---|
| [P6-01](../work-packages/P6-01-client-runtime-behaviours-web-manifest.md) | Client runtime behaviours & web manifest | M | opus | xhigh | B5 | done | [P1-13](../work-packages/P1-13-design-system-application-shell.md), [P2-21](../work-packages/P2-21-system-info-changelog-fresh-install-bootstrap.md) |
| [P6-02](../work-packages/P6-02-ldap-authentication-provider.md) | LDAP authentication provider | S | — | — | dropped | abandoned | [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md) |
| [P6-03](../work-packages/P6-03-demo-mode-demo-data-generator.md) | Demo mode & demo data generator | M | — | — | dropped | abandoned | [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md) |

Dropped and merged WPs keep their row with status `abandoned` ([ADR-011](../decisions/ADR-011-scope-reduction.md)).
<!-- mp:generated:end -->

## Dependency graph (within and into this phase)

<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->
Live and done WPs of this phase; arrows come from dependencies (split parents are expanded to their sub-WPs).

```mermaid
flowchart LR
  P6_01["P6-01<br/>Client runtime behaviours & web manifest"]:::done
  P1_13 --> P6_01
  P2_21 --> P6_01
  classDef done fill:#d4edda,stroke:#5a5;
```
<!-- mp:generated:end -->

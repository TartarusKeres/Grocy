# Phase 6 – Cross-cutting features

[<- all phases](README.md) · [STATUS.md](../STATUS.md)

## Goal

Client runtime behaviours (auto reload on DB change, wake lock, sounds, clock, custom CSS/JS, manifest), LDAP authentication and demo mode / demo data.

## Entry criteria

See each WP.

## Exit criteria

Feature parity for every item in reference/config-settings.md and reference/user-settings.md.

## Work packages

| WP | Title | Size | Depends on |
|---|---|---|---|
| [P6-01](../work-packages/P6-01-client-runtime-behaviours-web-manifest.md) | Client runtime behaviours & web manifest | M | [P1-13](../work-packages/P1-13-design-system-application-shell.md), [P3-01](../work-packages/P3-01-api-system-openapi.md), [P3-06](../work-packages/P3-06-api-printing-external-barcode-lookup.md) |
| [P6-02](../work-packages/P6-02-ldap-authentication-provider.md) | LDAP authentication provider | S | [P1-09](../work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md) |
| [P6-03](../work-packages/P6-03-demo-mode-demo-data-generator.md) | Demo mode & demo data generator | M | [P1-10](../work-packages/P1-10-localization-gettext-po-locale-resolution-format.md), all P2 |

## Dependency graph (within and into this phase)

```mermaid
flowchart LR
  P6_01["P6-01<br/>Client runtime behaviours & web manifest"]
  P6_02["P6-02<br/>LDAP authentication provider"]
  P6_03["P6-03<br/>Demo mode & demo data generator"]
  P1_13 --> P6_01
  P3_01 --> P6_01
  P3_06 --> P6_01
  P1_09 --> P6_02
  P1_10 --> P6_03
  all_P2 --> P6_03
  P1_09(["P1-09"]):::ext
  P1_10(["P1-10"]):::ext
  P1_13(["P1-13"]):::ext
  P3_01(["P3-01"]):::ext
  P3_06(["P3-06"]):::ext
  all_P2(["all P2"]):::ext
  classDef ext fill:#eee,stroke:#999,color:#555
```

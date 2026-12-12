# GATE-1 review: ADR-011 reduces what needs review

- To: GATE-1
- From: HUMAN
- Date: 2026-12-12
- Status: open
- Urgency: soon

## Context

[ADR-011](../decisions/ADR-011-scope-reduction.md) (Proposed) dropped features and third-party API compatibility after P1-02 froze the contracts.

## Request / information

- Accept or reject ADR-011 first; GATE-1 then reviews the contracts as they are. ADR-011 keeps them unchanged on purpose.
- Stubs and contract types for dropped features (batteries, tasks, equipment, calendar, userfields/user entities, API keys, LDAP, printing, demo, i18n catalogue) need no review; they stay as stubs with `// Dropped by ADR-011`.
- `OPTIONS` exports and API-key auth modes in `contracts/api.ts` stay in the types but are unused.

## Resolution

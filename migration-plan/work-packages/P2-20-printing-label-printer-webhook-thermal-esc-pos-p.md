# P2-20 · Printing: label printer webhook & thermal (ESC/POS) printer

> **Abandoned by [ADR-011](../decisions/ADR-011-scope-reduction.md):** label and thermal printing are dropped. Do not claim. Its stubs keep the dropped marker.

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M |
| Model | — |
| Effort | — |
| Release | dropped |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Server-side label webhooks and thermal printing.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/printing/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-20
- `helpers/WebhookRunner.php`
- `services/PrintService.php`
- `docs/label-printing.md`
- `controllers/Api/*PrintLabel*`

## Tasks

- [ ] Webhook runner (`LABEL_PRINTER_WEBHOOK`, JSON vs form body via `LABEL_PRINTER_HOOK_JSON`, extra params, server- vs client-side mode flag), label payload builders for product/stock entry/recipe/chore/battery identical to legacy.
- [ ] ESC/POS printing of the shopping list (network `TPRINTER_IP:PORT` or device file `TPRINTER_CONNECTOR`), header and notes options.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Webhook payloads byte-identical to legacy (captured with a local HTTP sink in tests).
- [ ] ESC/POS output compared against a recorded byte stream.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

# P2-19a · Grocycode parse & format

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | S |
| Model | sonnet |
| Effort | low |
| Release | base |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | [P2-19b](P2-19b-grocycode-barcode-images-label-page.md), [P3-04](P3-04-api-stock-reads-stock-entry.md), [P3-05](P3-05-api-stock-bookings-undo-merge-copy.md), [P4-04](P4-04-product-picker-barcode-workflows.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | Split of P2-19 (ADR-011) |

## Goal

Isomorphic grocycode parsing and formatting, used by pickers and by the API by-barcode routes.

## Owns (exclusive write scope)

- `web/src/lib/grocycode/**`
- `web/src/server/services/grocycode/**`

## Read first

- `mp brief P2-19a` (includes PROTOCOL rules, dependency handoffs and notes)
- [P2-19](P2-19-grocycode-barcode-images.md) (parent, shared background)
- `mp php Grocycode` (legacy helper)

## Tasks

- [ ] Parser/formatter for `grcy:<type>:<id>[:<extra>...]` with types `p` (product, may carry a stock id), `c` (chore), `r` (recipe). Type `b` (battery) is dropped: parse it as "unsupported".
- [ ] Server helper resolving a grocycode to product / stock entry for the stock API.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Unit tests cover every legacy grocycode form in the fixtures.

## Notes & pitfalls

## Handoff notes

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

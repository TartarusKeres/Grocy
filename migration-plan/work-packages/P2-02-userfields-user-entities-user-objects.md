# P2-02 · Userfields, user entities & user objects

| | |
|---|---|
| Phase | [2 – Domain core (server)](../phases/phase-2-domain-core.md) |
| Size | M (about one session) |
| Depends on | [GATE-1](GATE-1-human-review-contracts-stubs-and-adrs.md), [P1-09](P1-09-authentication-sessions-api-keys-permissions-req.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md), [P1-12](P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) |
| Unblocks | [P2-07](P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md), [P3-02](P3-02-api-generic-entity-endpoints-objects-userfields.md), [P3-12](P3-12-api-entity-matrix-permission-matrix-contract-cov.md), [P6-03](P6-03-demo-mode-demo-data-generator.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Custom fields on any entity and user-defined entities.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/server/services/userfields/**`
- `web/src/server/readmodels/userfield_values_resolved.ts`
- `web/src/server/hooks/userfield_values/prevent_empty_userfields_INS.ts`
- `web/src/server/hooks/userfield_values/prevent_empty_userfields_UPD.ts`
- `web/src/server/hooks/userfield_values/userfield_values_special_handling_INS.ts`
- `web/src/server/hooks/userfields/cascade_userfield_removal.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P2-02
- `services/UserfieldsService.php`
- `controllers/GenericEntityController.php`
- `controllers/Api/GenericEntityApiController.php (userfields parts)`
- `localization/userfield_types.pot`

## Tasks

- [ ] Field types list, fields per entity, get/set values (incl. the `stock` entity special case where `object_id` is a transaction id on insert), all values per entity (for list endpoints).
- [ ] User entities/objects helpers used by pages and the generic API.

### Read models (one checkbox per legacy view - see [db-views.md](../reference/db-views.md))

- [ ] `userfield_values_resolved` (35 SQL lines) -> parity test on `empty`, `demo`, `edge`

### Hooks (one checkbox per legacy trigger - see [db-triggers.md](../reference/db-triggers.md))

- [ ] `userfield_values.prevent_empty_userfields_INS` (AFTER INSERT, fire order 2/2) -> trigger-parity test
- [ ] `userfield_values.prevent_empty_userfields_UPD` (AFTER UPDATE, fire order 1/1) -> trigger-parity test
- [ ] `userfield_values.userfield_values_special_handling_INS` (AFTER INSERT, fire order 1/2) -> trigger-parity test
- [ ] `userfields.cascade_userfield_removal` (AFTER DELETE, fire order 1/1) -> trigger-parity test

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Notes & pitfalls

- `userfield_values_special_handling_INS` rewrites rows right after insert - replicate exactly.

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

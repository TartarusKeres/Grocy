# Read model (port of one legacy SQL view)

1. Open the stub `web/src/server/readmodels/<view>.ts`; its header holds the legacy SQL. Dependent views: `mp sql <name>`.
2. Implement `export const <view>: ReadModel<Row>` (`@/server/contracts` `ReadModel`): `name`, `columns` in legacy order, `query(ctx, options)`.
3. Relational views: one aggregation pipeline (`$lookup`, `$group`). Recursive/graph views: load the needed collections and compute in TypeScript.
4. Serialisation (data-model.md): `""` stored, `null` returned; numbers as numbers; legacy column order.
5. Time only from `ctx.clock`; user settings from `ctx.userSettings`.
6. Test `readmodels/<view>.int.test.ts`: `expectReadModelParity("<view>", fixture)` for `empty`, `demo`, `edge` (start with `edge`). Ignore rows of features dropped by ADR-011 only if the parity helper already does.
7. Over 200 ms on `demo`? Note it in the handoff.

Worked example: _(the first done read-model WP appends a 10-line pointer to its best file here, via a plan: commit)_

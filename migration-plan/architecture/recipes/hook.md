# Hook (port of one legacy SQL trigger)

1. Open the stub `web/src/server/hooks/<table>/<trigger>.ts`; its header holds the trigger SQL (the spec). Related triggers: `mp sql --on <table>`.
2. Implement the `TriggerHook` (`@/server/contracts`): `name`, `table`, `timing`, `event`, optional `when`, `run(ctx, NEW, OLD)`.
3. Write only through `ctx.repository` so nested hooks fire. `RAISE(ABORT, 'msg')` → `throw new ConstraintError('msg')` with the identical message.
4. INSTEAD OF triggers on views become write helpers; document in the handoff if a hook is N/A by design.
5. Test `hooks/<table>/<trigger>.int.test.ts`: `expectTriggerParity(fixture, sql, repositoryCall, tablesToCompare)`.
6. Hooks for tables of dropped features (ADR-011): leave the stub, add `// Dropped by ADR-011`.

Worked example: _(appended by the first done hook WP)_

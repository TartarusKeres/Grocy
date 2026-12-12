# Page (`web/src/app/(app)/<route>/page.tsx`)

1. Behaviour reference: `oracle/ui-capture/base/<route-slug>.md` (P0-04a); legacy source only for details (`mp php <Controller>::<Action>`, the Blade view and its JS).
2. Use a P4-11 page template; only shadcn/ui and `components/grocy/*`. Feature code in `web/src/features/<feature>/`.
3. Reads: Server Component calling services/read models. Writes: the typed `/api` client (P1-11) from client components.
4. Strings in plain English (legacy wording); numbers and dates via `src/lib/format`. Hide dropped features.
5. Playwright smoke test `web/tests/e2e/<feature>.spec.ts` covering the primary action.
6. Extension points for later releases (pictures, camera, external lookup): leave one named slot, not dead UI.

Worked example: _(appended by the first done page WP)_

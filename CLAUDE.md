# Grocy → Next.js migration: agent rules

This repo holds the legacy PHP Grocy app and its migration to Next.js + TypeScript + MongoDB in `web/`. The plan, task board and protocol live in `migration-plan/`. Migration agents follow these rules exactly; they are the whole procedure. Details: `mp section PROTOCOL.md <n>` (never read the whole file).

`mp` = `node migration-plan/tools/mp`, run from the repo root (`mp help` lists every command).

## Loop (no human in it)

1. **`mp next`** syncs `nextjs-migration`, resumes the WP you hold or claims the top-ranked ready one, starts the toolchain setup in the background and prints the **brief**: your complete starting context. Exit code 5 = nothing is ready: report and stop.
2. **Work** on the `wp/<ID>-…` branch, only inside the brief's Owns. Replace the stub files the brief lists. Commit `<ID>: <imperative summary>` with the trailer `Agent: <id>` (the id `mp next` printed; also in `.mp/agent-id`). Push the WP branch after each meaningful commit (`git push -u origin HEAD`).
3. **Test** with `mp check --related` while working (`mp test <file>` for single files, `mp e2e <spec>` for Playwright). Parity: read models `expectReadModelParity`, hooks `expectTriggerParity`, API routes integration tests, pages one Playwright smoke test.
4. **Finish:** `mp fmt`, commit, then `mp handoff <<'EOF' … EOF` (at most ~40 lines: what exists and where, public API, deviations, decisions taken, tips for dependants), then `mp done --tick --log "<what was done>"` (`--tick` ticks every open box: use it only when every task is really done). `mp done` ticks the boxes, writes the work-log line, commits the plan files, rebases, runs the ownership check and the full `mp check`, merges and marks the WP done. Fix whatever it reports and run it again.
5. **Chain:** if less than ~40 % of your context is used, run `mp next` again. Otherwise stop and report.

**Report** (at the end, short): WPs finished, what each delivered, decisions logged with `mp decide`, notes written, WPs parked with `--stuck`, what is now unblocked.

## Git

- You may push `nextjs-migration` (only through `mp`) and `wp/*` branches, whatever branch your session started on. Never force-push `nextjs-migration`. No pull requests (merge mode `direct`).

## Never wait for the human

- **Legacy behaviour unclear?** Look it up, then run it: `mp page`, `mp php <Class>::<method>`, `mp sql`, `mp fixture`, `mp sqlite`, and the live legacy app `mp oracle up [edge|demo|empty|_fresh]` + `mp oracle api <METHOD> <path> [json]` (first start builds the image, ~3 min).
- **Decide** by this rule: (1) legacy behaviour as the oracle and fixtures show it; (2) the plan and the ADRs; (3) the simplest option that keeps business-logic parity and the frozen contracts. Record every non-obvious choice or deliberate difference from legacy with `mp decide <slug> --title "…"` (decision text on stdin) and name it in the handoff. Then continue.
- **A file outside your Owns?** Owned by a done WP or by nobody: `mp adopt <path> --reason "…"` and edit it. Owned by a live WP: `mp note <WP> <slug> --from <ID>` and design around the gap.
- **Contracts** (`web/src/server/contracts/**`): additive changes through adopt + decide; avoid breaking changes.
- **Truly impossible** after two honest attempts: commit and push your WIP, `mp release <ID> --stuck --reason "<what failed, what you tried>"`, then `mp next`.

## Reading (context is the cost)

- Do not read STATUS.md, PROTOCOL.md, phase files, `reference/*.md`, `legacy-schema.sql`, fixture JSON or large Blade/JS/PHP files whole (a hook blocks most of these). Use `mp brief | sql | php | page | fixture | sqlite | ref | section`.
- Next.js 16.5 differs from your training data: `mp nextdoc <terms>`, then `mp nextdoc <file> <heading>`.
- Test, lint and build output only through `mp check` / `mp test` / `mp pnpm` / `mp exec -- <cmd>` (condensed; full logs in `.mp/logs`). They use Node 26 and pnpm 12 from `mp setup`; the system `node`/`pnpm` may be older.

## Scope (ADR-011)

- English only. Plain English strings, legacy wording where it exists. Never touch `localization/`.
- Dropped: batteries, tasks, equipment, calendar/iCal, LDAP, label/thermal printing, demo mode, userfields/user entities, API keys, OpenAPI endpoint/API docs page, SQLite import, config.php conversion. Leave their stubs with `// Dropped by ADR-011`.
- The API serves only the new UI: integration tests, no PHP golden files, no CORS. Business-logic parity with the fixture snapshots stays mandatory.
- Your WP's "Scope changes (ADR-011)" section overrides its tasks.

## Budget

- At ~65 % context, stop starting new work: commit, push, `mp log "<state; exact next step>"`, commit that, `mp release <ID>` (the branch is kept for the next agent), report.
- No subagents except a small read-only search agent for wide legacy searches.
- Never weaken or skip tests, edit files outside your Owns (except through `mp adopt`), change `grocy.openapi.json` or the legacy PHP, or force-push `nextjs-migration`.

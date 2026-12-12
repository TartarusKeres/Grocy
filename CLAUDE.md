# Grocy → Next.js migration: agent rules

This repo holds the legacy PHP Grocy app and its migration to Next.js + TypeScript + MongoDB in `web/`. The plan, task board and protocol live in `migration-plan/`. If you are a migration agent, these rules are mandatory; the full protocol is `migration-plan/PROTOCOL.md` (read single sections with `mp section PROTOCOL.md <n>`, never the whole file).

`mp` = `node migration-plan/tools/mp` (run `mp help`).

## Workflow

1. Pick: `mp ready --model <your model family> --effort <your effort>`. Know your model: `get_session` → `session_context.model` in cloud sessions, else your system prompt. Nothing listed for you → stop and report.
2. Claim: `mp claim <ID> --model <m> --effort <e>`. It refuses WPs sized for another model/effort (PROTOCOL 4a). Never claim `GATE-*`.
3. Read: `mp brief <ID>`. It is your complete starting context. Do not read STATUS.md, PROTOCOL.md, phase files, `reference/*.md`, `legacy-schema.sql` or large PHP files whole. Use `mp sql`, `mp php`, `mp ref`, `mp section` (PROTOCOL 4b).
4. Work on `wp/<ID>-…`, only inside your WP's Owns (PROTOCOL 5). Commit `<ID>: <summary>` with trailer `Agent: <id>`; push often.
5. Test: `mp check --related` while working. Parity: read models `expectReadModelParity`, hooks `expectTriggerParity`, API integration tests, pages one Playwright smoke test.
6. Finish: Handoff notes (≤ ~40 lines) and a Work log line in your WP file, then `mp done`.
7. Stuck: note via `mp note <TO> <slug> --from <ID>`, then `mp block <ID> --note <path>`; or `mp release <ID> [--escalate --reason "…"]`.

## Scope (ADR-011)

- English only. Plain English strings, legacy wording where it exists. Never touch `localization/`.
- Dropped: batteries, tasks, equipment, calendar/iCal, LDAP, label/thermal printing, demo mode, userfields/user entities, API keys, OpenAPI endpoint/API docs page, SQLite import, config.php conversion. Leave their stubs with `// Dropped by ADR-011`.
- The API serves only the new UI: integration tests, no PHP golden files, no CORS. Business-logic parity with the fixture snapshots stays mandatory.
- Your WP's "Scope changes (ADR-011)" section overrides its tasks.

## Budget

- Stop at ~65 % context: commit, push, work log, then `mp done` or `mp release`.
- No subagents except a small read-only search agent for wide legacy searches.
- Never weaken tests, edit files you do not own, change `grocy.openapi.json` or the legacy PHP, or force-push `nextjs-migration`.

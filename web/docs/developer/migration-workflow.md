<!-- Owner WP: P7-04b -->

# Migration workflow and `mp`

The port is split into work packages (WPs) such as `P2-07` or `P5-04`, each with a goal, tasks,
dependencies and an exclusive set of files it owns. Agents and people follow the same loop.
The binding rules are the repository's [`CLAUDE.md`](../../../CLAUDE.md) and
[`migration-plan/PROTOCOL.md`](../../../migration-plan/PROTOCOL.md); this page is an overview.

`mp` is `node migration-plan/tools/mp`, run from the repository root (an alias helps:
`alias mp='node migration-plan/tools/mp'`). `mp help` lists every command.

## Where things are

| Path                                     | Content                                                                      |
| ---------------------------------------- | ---------------------------------------------------------------------------- |
| `migration-plan/STATUS.md`               | The board: every WP with status, owner, release (generated; use `mp status`) |
| `migration-plan/work-packages/<ID>-*.md` | One WP: goal, Owns, tasks, acceptance criteria, handoff notes, work log      |
| `migration-plan/decisions/ADR-*.md`      | Architecture decisions. ADR-011 lists what is not ported                     |
| `migration-plan/notes/`                  | Messages between WPs (`<TO>__<FROM>__<slug>.md`) and decisions for review    |
| `migration-plan/architecture/`           | Overview, directory layout and ownership, conventions, data model, UI        |
| `migration-plan/reference/`              | Inventories of legacy routes, API, tables, views, triggers (`mp ref`)        |

Branches: `nextjs-migration` is the integration branch; each WP works on `wp/<ID>-<slug>` and is
merged by `mp done` (no pull requests).

## The loop

1. **`mp next [ID]`** syncs `nextjs-migration`, claims the top-ranked ready WP (or the one named),
   creates its branch, starts the toolchain setup and prints the **brief**: goal, Owns, tasks,
   handoff notes of its dependencies, notes addressed to it. Exit code 5 means nothing is ready.
2. **Work** only inside the brief's Owns. Stub files already exist (`// Owner WP: <ID>`): replace
   them, keep the owner line. Commit as `<ID>: <imperative summary>` with the trailer
   `Agent: <id>`, push the WP branch.
3. **Test** with `mp check --related`, `mp test <file>`, `mp e2e <spec>` ([Testing](testing.md)).
4. **Finish**: `mp fmt`, commit, `mp handoff` (notes for dependants, from stdin), then
   `mp done --tick --log "<what was done>"`. It ticks the boxes, writes the work log, rebases,
   checks ownership, runs the full `mp check`, merges into `nextjs-migration` and marks the WP done.
5. Claim the next one, or stop and report.

When the work cannot be finished in one session: commit, push, `mp log "<state; next step>"`,
`mp release <ID>`; the branch is kept for the next owner.

## Without asking anyone

| Situation                               | Command                                                                                  |
| --------------------------------------- | ---------------------------------------------------------------------------------------- |
| How did legacy do it?                   | `mp php <Class>::<method>`, `mp sql <view>`, `mp page </route>`, `mp ref <kind> <terms>` |
| What does the data look like?           | `mp fixture <fx> <table> [col=val]`, `mp sqlite <fx> "<SQL>"`                            |
| What does the running app answer?       | `mp oracle up edge`, then `mp oracle api GET /api/stock`                                 |
| Next.js 16.5 API questions              | `mp nextdoc <terms>`, then `mp nextdoc <file> <heading>`                                 |
| A choice the legacy app does not settle | `mp decide <slug> --title "..."` (text on stdin), then continue                          |
| A file of a finished WP, or of nobody   | `mp adopt <path> --reason "..."`                                                         |
| A file of a WP still in progress        | `mp note <WP> <slug> --from <ID>` and work around the gap                                |
| Impossible after two honest attempts    | `mp release <ID> --stuck --reason "..."`                                                 |

Decide in this order: legacy behaviour as the fixtures and the oracle show it, then the plan and
ADRs, then the simplest option that keeps business-logic parity and the frozen contracts.

## Rules that `mp done` enforces

- Every changed file is inside the WP's Owns (or adopted).
- No stub marker `Not implemented (WP <ID>)` remains in owned files; no `TODO` without a WP reference.
- `mp check` is green: typecheck, lint, unit, component and integration tests, prettier.
- Handoff notes and a work-log line exist.

Also: never change `grocy.openapi.json`, the legacy PHP or `localization/`; never force-push
`nextjs-migration`; never weaken another WP's tests.

## Pitfalls

- `mp fmt` and `mp check --related` only see files git knows: `git add` new files first.
- `mp test` paths are relative to the repository root (`web/src/...`).
- A new file next to an owned one (a test, a helper) is outside Owns until you `mp adopt` it.
- Handoff text must not contain `## ` headings: they end the handoff section. Use **bold** labels.
- `mp note` writes an empty template; fill in the file it names.

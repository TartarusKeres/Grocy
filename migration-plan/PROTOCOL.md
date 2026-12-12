# Agent protocol

These rules let many agents work at the same time without doing the same work twice or editing the same file. They are mandatory. If a rule blocks you, write a note to the human (section 9). Do not work around a rule.

Placeholders used below: `$INT` is the integration branch and `$MODE` is the merge mode, both from [README.md](README.md) "Project settings". `<ID>` is a WP id such as `P2-05`. `<agent>` is your agent id.

---

## 1. Identity

- Your agent id is `agent-` plus 4 random hex characters. `mp claim` creates one and keeps it in `.mp/agent-id`; pass `--agent <id>` to choose your own.
- Use this id in STATUS.md, in the WP work log and as a commit trailer: `Agent: <agent>`.
- Hold **at most one** WP in `in-progress` at a time.

## 2. WP lifecycle

```mermaid
stateDiagram-v2
  [*] --> todo
  todo --> in_progress: claim (section 4)
  in_progress --> review: MODE=pr, PR opened
  in_progress --> done: MODE=direct, merged (section 10)
  review --> done: human merges
  in_progress --> blocked: needs answer/dependency (section 9)
  blocked --> in_progress
  in_progress --> todo: released (section 11)
  in_progress --> split: split into sub-WPs (section 8.1)
  todo --> abandoned: human only
```

- In STATUS.md the status is written `in-progress`.
- A WP is **ready** when its status is `todo` and every dependency is `done`. A dependency with status `split` counts as done only when all of its sub-WPs (`<ID>a`, `<ID>b`, …) are `done`.
- `GATE-*` rows belong to the human. Never claim them.

## 3. Picking a WP

1. Run `node migration-plan/tools/mp ready --model <your model> --effort <your effort>`. It syncs nothing; run `git pull --ff-only` on `$INT` first if you are not fresh.
2. Take the first line. The ranking is: release (`base` first, see [RELEASES.md](RELEASES.md)), then the critical path, then how many WPs it unblocks.
3. If nothing is listed for your model and effort, stop and tell the human (the output says which tiers have ready work). Never start a WP before its dependencies are done, not even "partially". Never pick a WP sized for another tier.

Notes to `ALL` reach you through the digest inside `mp brief`.

## 4. Claiming (git is the lock)

```bash
node migration-plan/tools/mp claim <ID> --model <your model> --effort <your effort>
```

`mp claim` syncs `$INT`, checks that the WP is ready and sized for you (section 4a), sets your STATUS row to `in-progress`, commits `plan: claim <ID>` with the trailers `Agent`, `Model` and `Effort`, and pushes. Pushing the row is the lock: if another agent pushed first, `mp claim` reports that you lost (exit code 4) and changes nothing; pick again. On success you are on `wp/<ID>-<slug>` (a released WIP branch is reused).

Then run `mp brief <ID>`. It contains your WP file, the scope changes, the handoff notes of your dependencies, the notes addressed to you, the notes to ALL, the relevant conventions and pattern cards. Read nothing else up front.

If your environment cannot push to `$INT` (for example, you may only push to one pre-assigned branch), do not claim. Tell the human in chat and stop.

## 4a. Sizing: model, effort and budgets

Every WP has a **Model** (`haiku`, `sonnet`, `opus`) and an **Effort** (`low`, `medium`, `high`, `xhigh`) in STATUS.md and in its header. They are chosen so the cheapest model that can do the WP well does it.

1. **Exact match.** Claim only WPs whose Model family and Effort equal your session's. A bigger model on a small WP wastes budget; a smaller one fails it. `mp claim` refuses a mismatch (exit code 3), and CI (`mp lint --commits`) flags claim commits whose trailers do not match the row. If the SessionStart hook recorded your session model in `.mp/session-model`, `mp claim` also refuses a `--model` that differs from it.
2. **Know your model.** In a cloud session call `get_session` and use `session_context.model`; otherwise use the model named in your system prompt. Effort: the value you were launched with (`claude --effort`, or the session's effort). If you cannot tell, stop and ask the human.
3. **Launching.** The human starts agents with `mp launch <ID>`, which prints the exact model, effort and prompt.
4. **Context budget.** `mp brief` should stay under ~12k tokens; `mp claim` refuses a WP whose brief exceeds twice that (split it first, section 8.1). When your context is about 65 % full, stop starting new work: commit, push, write the work log line and either finish or release.
5. **Escalation.** After two honest attempts that fail the Definition of Done, or when the WP is clearly beyond your tier, push your WIP and run `mp release <ID> --escalate --reason "<what failed>"`. That moves the row one tier up (haiku → sonnet → opus, then opus effort up), keeps your branch, and writes a note to HUMAN. Never use `max` effort; `xhigh` only arrives through escalation.
6. **Chaining.** After `mp done`, you may claim one more WP only if it has the same Model and Effort, is in the same domain (shares dependencies or code with the one you finished) and your context is under 40 %. Otherwise end the session; a fresh session is cheaper than a full one.
7. **No subagents**, except a read-only search agent on the smallest model for wide searches of the legacy code. Their results enter your context anyway; most lookups are cheaper with `mp`.

## 4b. Reading rules

Context is the main cost. Every token you read is re-sent on every later turn.

| Need | Use | Never |
|---|---|---|
| Your task, scope, dependencies, notes | `mp brief <ID>` | reading STATUS.md, phase files or other WP files whole |
| A protocol rule | CLAUDE.md, then `mp section PROTOCOL.md <n>` | reading PROTOCOL.md whole |
| Legacy SQL | the header of your stub file; `mp sql <name>`, `mp sql --on <table>` | reading `reference/legacy-schema.sql` |
| Legacy PHP | `mp php <Class>` (method list), `mp php <Class>::<method>` | reading `services/StockService.php` and other large files whole |
| Inventories (endpoints, routes, tables, permissions, settings) | `mp ref <name> <terms>` | reading `reference/*.md` whole |
| Any other markdown section | `mp section <file> <heading>` | |
| Test results | `mp check --related` while working; `mp check` once | piping full test or lint logs into your context |

A Claude Code hook (`migration-plan/tools/hooks/guard-read.mjs`) blocks whole-file reads of the files in the "Never" column.

## 5. Ownership

1. **Owns = exclusive write scope.** While your WP is `in-progress`, you may create, modify and delete files only inside the paths listed under "Owns" in your WP file, plus the always-allowed files below.
2. **Always allowed:**
   - your own row in `STATUS.md`;
   - your own WP file;
   - new files in `notes/`;
   - new WP files and their STATUS rows, when splitting or adding discovered work (section 8);
   - new ADR files with status Proposed;
   - the shared-append files in section 6, under the rules given there.
3. **Everything else is read-only for you.** That includes other WPs' files, any file a `done` WP produced, the legacy PHP application (all of `controllers/`, `services/`, `views/`, `public/`, `migrations/`, `localization/`, `routes.php`, …) and `grocy.openapi.json`. The OpenAPI file is the public contract: any change to it needs human approval through an ADR.
4. **Stubs.** P1-02 creates a stub for every future file. The header comment of each stub names its owner WP. A stub belongs to that WP. Replace it; do not create a parallel file.
5. **Frozen after done.** When a WP is `done`, its files may be changed only by:
   - a later WP whose "Owns" explicitly lists the path (handover, for example `vitest.config.ts` passing from P1-01 to P1-12), or
   - a `FIX-NNN` WP (section 8.2).
6. **Need a change in a file you do not own?** Write a note to the owning WP (or to `HUMAN` if that WP is `done`) and design around the gap until it is resolved. Small, isolated helpers you need may live inside your own folder.
7. **Check before you merge.** `mp owns-check` (also run by `mp done`) compares `git diff --name-only origin/$INT...HEAD` with your Owns, the always-allowed list and section 6.

## 6. Shared-append files

These few files cannot have a single owner. Only the operations listed here are allowed on them.

| File(s) | Allowed | On a git conflict |
|---|---|---|
| `migration-plan/STATUS.md` | change your own row; add rows for your splits or discovered WPs (section 8) | keep upstream for all other rows, re-apply your change |
| `web/package.json`, `web/pnpm-lock.yaml` | **add** dependencies (`pnpm add`). Never remove, upgrade or downgrade an existing one; ask with a note to `HUMAN` instead | take upstream for both files, then re-run `pnpm add <your packages>` |
| `web/src/components/ui/*` (shadcn) | add a new component with `pnpm dlx shadcn add <name>`. Never edit an existing file | keep the upstream file |
| `.gitignore`, `web/.gitignore` | append lines | keep both sides |

## 7. Definition of Done (applies to every WP)

1. Every task and acceptance checkbox in the WP file is ticked. If something is consciously deferred, it is written down and points to a new `FIX-`/`ADD-` WP.
2. `mp check` is green (`pnpm -C web check`: typecheck, lint, unit and integration tests). `mp done` runs it.
3. Parity proven where it applies:
   - read models: parity with snapshots (`expectReadModelParity`);
   - hooks: trigger parity (`expectTriggerParity`);
   - API: integration tests against Next.js for every operation (ADR-011; no PHP golden files);
   - pages: a Playwright smoke test.
4. Nothing unfinished in owned files:
   - no stub marker remains (`git grep "Not implemented (WP <ID>)" web/` is empty). Stubs of features dropped by ADR-011 get `// Dropped by ADR-011` instead of the marker and keep their 501/placeholder body;
   - no `TODO` without a WP/FIX reference;
   - no `console.log` debugging left behind.
5. The ownership diff check (section 5.7) passes.
6. **Handoff notes** are written in the WP file: what exists, where, public API, deviations, gaps, tips for dependants, in at most ~40 lines (dependants see only the first 60 lines). The **work log** is updated. `mp done` refuses without both.
7. User-facing strings are plain English, using the legacy wording where one exists (ADR-011). No `.pot` files.
8. Every deliberate difference from legacy **business logic** (read models, hooks, service behaviour) is listed in the handoff notes, and a note to `HUMAN` asks for it to be accepted. API shape differences need no note (ADR-011).
9. The STATUS row is `done` (`MODE=direct`) or `review` (`MODE=pr`).

## 7a. ADR-011 rules (apply to every WP)

[ADR-011](decisions/ADR-011-scope-reduction.md) overrides older WP text. A WP's own "Scope changes (ADR-011)" section overrides its tasks.

- **Dropped, do not build:** languages other than English, batteries, tasks, equipment, calendar/iCal, LDAP, label and thermal printing, demo mode, userfields/user entities/user objects, API keys, the OpenAPI endpoint and API docs page, SQLite import, config.php conversion, upgrade from the PHP app. Their flags are forced off and their navigation is hidden.
- **Ignore** task lines about `.po` files, locales, Plural-Forms, Transifex, `i18n-pending`, contract scenarios, golden files, CORS, legacy session/API-key/hash compatibility, or the dropped features above. Do not tick them; `mp done` accepts unticked boxes that mention ADR-011, or use `--force` when the WP's Scope changes section covers them.
- **Keep:** parity of business logic with the fixture snapshots and the SQLite oracle (read models, hooks), legacy field names and paths, the frozen P1-02 contracts.

## 8. Changing the plan

The plan is expected to evolve. Make plan-only changes in separate commits with the prefix `plan:`, pushed to `$INT`. Never mix plan changes with code.

STATUS.md is the single source of truth for size, model, effort, release and dependencies. After changing any of them, or adding or splitting WPs, run `mp graph` (regenerates WP headers, phase tables and graphs, waves, RELEASES.md) and `mp lint`. A new WP gets a Model and Effort like the others: the cheapest tier that can do it well.

### 8.1 Splitting your WP

Split when the WP will clearly take more than about two sessions, or when part of it can move forward independently.

1. Create `<ID>a`, `<ID>b`, … WP files from the template in [work-packages/README.md](work-packages/README.md).
2. Divide the Owns between them. The sets must not overlap.
3. Add their rows to STATUS.md directly below the parent row, with Size, Model, Effort and Release each.
4. Set the parent row to `split`.
5. You may keep one sub-WP claimed.

Dependants keep pointing at the parent. The parent counts as done when all sub-WPs are done (section 2).

### 8.2 Discovered work and fixes

- `FIX-NNN`: a defect in the files of a `done` WP.
- `ADD-NNN`: needed work that no WP covers.

For either:

1. Create `work-packages/FIX-NNN-<slug>.md` or `work-packages/ADD-NNN-<slug>.md`, using the next free number.
2. Give it a precise Owns list.
3. Add a row under "Fixes & discovered work" in STATUS.md.

If two agents pick the same number, the second push hits an add/add conflict. That agent renumbers. Do **not** silently widen your own WP to cover discovered work.

### 8.3 Moving scope between WPs

Allowed only in one of these cases:

- both WPs are `todo`;
- you own the WP that gives the scope away.

Update both WP files and every inventory row (`reference/*.md`) that names the old owner, in the same commit.

### 8.4 Correcting inventories and architecture docs

Factual corrections are allowed for anyone, in a `plan:` commit. Examples: a wrong column list, a missing endpoint, a clearer explanation. Ownership changes follow section 8.3. Changes in substance (for example a different technology or a different id strategy) need an ADR.

### 8.5 ADRs

1. Add `decisions/ADR-NNN-<slug>.md` with status `Proposed`.
2. Write a note to `HUMAN`.
3. Until the human accepts it, apply it only inside your own Owns.

After GATE-1, any change to `web/src/server/contracts/**` requires an accepted ADR and a FIX WP.

## 9. Communication and blocking

- **Notes.** `mp note <TO> <slug> --from <ID>` creates `notes/<TO>__<FROM>__<slug>.md` from the template, where `<TO>` is a WP id, `HUMAN` or `ALL`. After writing an `ALL` note, run `mp digest` and commit `notes/DIGEST.md` with it.
  - The owner of `<TO>` (or the next agent to claim it) resolves the note: they append a "Resolution" section and set `Status: resolved`.
  - Never delete notes.
- **Blocked.** If you cannot continue because of a question or a missing dependency behaviour:
  1. Write the note.
  2. Run `mp block <ID> --note <path>` (pushes your WIP branch and the row change). `mp touch <ID>` unblocks.
  4. If the block will be long, release the WP instead (section 11).
- **Questions about legacy behaviour** are answered by running the oracle (P0-01, P0-03), not by guessing. If the oracle is not available yet, write the question down in your work log and in a note to `HUMAN`.

## 10. Completing and merging

```bash
node migration-plan/tools/mp done          # from your wp/<ID>-… branch, clean tree
```

`mp done` checks the handoff notes, work log, ticked boxes and stub markers, rebases on `origin/$INT`, runs the ownership check and `mp check`, pushes the WP branch, then:

- **`MODE=direct`:** fast-forwards `$INT`, sets your row to `done` and pushes (retrying if `$INT` moved).
- **`MODE=pr`:** sets your row to `review`; open a PR into `$INT` titled `<ID>: <title>`. The human merges and sets `done`.

`--no-check` is only for WPs that change nothing under `web/`. Commit messages on WP branches use `<ID>: <imperative summary>` with the trailer `Agent: <agent>`.

## 11. Session hygiene

Context windows end. Leave the WP resumable at all times.

- Commit and push your WP branch often. WIP commits are fine on WP branches.
- End every session with a work-log line: date, agent id, what was done, the exact next step.
- Choose one of these:
  - **Keep the claim.** The WP stays `in-progress`. Run `mp touch <ID>` at least once a day, or the claim goes stale.
  - **Release it.** `mp release <ID>` pushes your WIP branch and sets the row back to `todo` (Branch kept, so the next agent continues from it). Add `--escalate --reason "…"` if the WP needs a bigger tier (section 4a).
- Only the human reassigns a stale claim (older than 24 h). Never take over another agent's `in-progress` WP.

## 12. Never

- Edit another WP's owned files, or a `done` WP's files, except through section 5.5.
- Modify legacy PHP, views, migrations, `localization/*.po*` or `grocy.openapi.json`. The exceptions are P8-06 and accepted ADRs.
- Force-push `$INT`, or rewrite history that others may have pulled.
- Change status rows that are not yours, except to add rows (section 8) or to fix a merge conflict.
- Weaken, skip or delete tests (yours or others') to get green. Write a note instead.
- Make a deliberate behaviour change to the public API without an accepted ADR.

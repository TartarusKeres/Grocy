# Agent protocol

These rules let agents work one after another or at the same time, without a human in the loop, without doing the same work twice or editing the same file. They are mandatory. If a rule blocks you, use the escape hatches in sections 5.6 and 9 (adopt, decide, note, stuck). Do not work around a rule.

Placeholders used below: `$INT` is the integration branch and `$MODE` is the merge mode, both from [README.md](README.md) "Project settings". `<ID>` is a WP id such as `P2-05`. `<agent>` is your agent id.

---

## 1. Identity

- Your agent id is `agent-` plus 4 random hex characters. `mp next` (or `mp claim`) creates one and keeps it in `.mp/agent-id`; pass `--agent <id>` to choose your own.
- Use this id in STATUS.md, in the WP work log and as a commit trailer: `Agent: <agent>`.
- Hold **at most one** WP in `in-progress` at a time. You may do several WPs one after another in a session (section 11).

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
- A ready WP with an open `notes/HUMAN__<ID>__stuck-*.md` note is **parked**: `mp next` skips it until the human resolves the note (section 9).

## 3. Picking a WP

Run `node migration-plan/tools/mp next`. It syncs `$INT`, resumes the WP you already hold (same agent id), takes over a stale claim (section 11), or claims the first pickable WP in this ranking: release (`base` first, see [RELEASES.md](RELEASES.md)), then the critical path, then how many WPs it unblocks. It then prints the brief. `mp next <ID>` aims at one WP.

If nothing is ready, `mp next` exits with code 5 and says what is in progress and what waits on the human. Stop and report that. Never start a WP before its dependencies are done, not even "partially".

`mp ready` shows the ranked list without claiming. Notes to `ALL` reach you through the digest inside the brief.

## 4. Claiming (git is the lock)

`mp next` claims through `mp claim <ID>`, which syncs `$INT`, checks that the WP is ready, sets your STATUS row to `in-progress`, commits `plan: claim <ID>` with the trailers `Agent`, `Model` and `Effort` (the agent tier) and pushes. Pushing the row is the lock: if another agent pushed first, the claim reports that you lost (exit code 4) and changes nothing; `mp next` then tries the next WP by itself. On success you are on `wp/<ID>-<slug>` (a released WIP branch is reused, so you continue from it).

The brief contains your WP file, the scope changes, the stub files to replace, the handoff notes of your dependencies, the notes addressed to you, the notes to ALL, the UI capture notes of your pages, the relevant conventions and pattern cards. Read nothing else up front.

You may push `$INT` (through `mp` only) and `wp/*` branches whatever branch your session was started on; the agent prompt grants this. If pushing is refused anyway, stop and report it.

## 4a. One agent tier and budgets

1. **One tier.** Every remaining WP is done by the model and effort in README "Agent tier" (`opus` / `xhigh`). STATUS keeps Model/Effort columns for history; `mp lint` holds every live row to the tier. There is no escalation.
2. **Context budget.** `mp brief` should stay under ~12k tokens; `mp claim` refuses a WP whose brief exceeds twice that (split it first, section 8.1). When your context is about 65 % full, stop starting new work: commit, push, write the work-log line and either finish or release (section 11).
3. **Chaining.** After `mp done`, run `mp next` again if less than ~40 % of your context is used. Otherwise end the session with the report; a fresh session is cheaper than a full one.
4. **No subagents**, except a small read-only search agent for wide searches of the legacy code. Their results enter your context anyway; most lookups are cheaper with `mp`.

## 4b. Reading and running rules

Context is the main cost. Every token you read is re-sent on every later turn.

| Need | Use | Never |
|---|---|---|
| Your task, scope, dependencies, notes, stubs | `mp next` (prints the brief), `mp brief <ID>` | reading STATUS.md, phase files or other WP files whole |
| A protocol rule | CLAUDE.md, then `mp section PROTOCOL.md <n>` | reading PROTOCOL.md whole |
| Legacy SQL | the header of your stub file; `mp sql <name>`, `mp sql --on <table>` | reading `reference/legacy-schema.sql` |
| Legacy PHP | `mp php <Class>` (method list), `mp php <Class>::<method>` | reading `services/StockService.php` and other large files whole |
| Legacy pages | `mp page <ID or /route>`: UI capture note, Blade controls and strings, view-JS API calls, events and functions with line numbers; then a targeted read of a few lines | reading large Blade views or view JS whole |
| Expected data | `mp fixture <fx> <table/view> [col=val]`, `mp sqlite <fx> "<SQL>"` | reading fixture JSON or `grocy.db` |
| Legacy behaviour | `mp oracle up [fx]`, `mp oracle api <METHOD> <path> [json]` | guessing |
| Inventories (endpoints, routes, tables, permissions, settings) | `mp ref <name> <terms>` | reading `reference/*.md` whole |
| Next.js APIs | `mp nextdoc <terms>`, `mp nextdoc <file> <heading>` | reading `node_modules/next/dist/docs` files whole |
| Any other markdown section | `mp section <file> <heading>` | |
| Tests, lint, builds | `mp check --related`, `mp test <file>`, `mp e2e <spec>`, `mp pnpm …`, `mp exec -- …` (Node 26 + pnpm 12 from `mp setup`; condensed output) | piping full logs into your context; the system `node`/`pnpm` |

A Claude Code hook (`migration-plan/tools/hooks/guard-read.mjs`) blocks whole-file reads of most files in the "Never" column. Another (`session-start.mjs`) starts `mp setup` in the background; `mp next` does the same, and every `mp` command that needs the toolchain waits for it.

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
4. **Stubs.** P1-02 created a stub for every future file. The header comment of each stub names its owner WP. A stub belongs to that WP. Replace it; do not create a parallel file. The brief lists your stubs.
5. **Frozen after done.** When a WP is `done`, its files may be changed only by:
   - a later WP whose "Owns" explicitly lists the path (handover, for example `vitest.config.ts` passing from P1-01 to P1-12, or an `mp adopt` line), or
   - a `FIX-NNN` WP (section 8.2).
6. **Need a change in a file you do not own?**
   - Owned by a `done` or `abandoned` WP, or by nobody: `mp adopt <path...> --reason "…"`. It adds the path to your Owns (`adopted from <WP>: <reason>`) and logs the decision for the human's later review. Then edit it. Keep the change minimal and keep the original owner's tests green.
   - Owned by a live WP (`todo`, `in-progress`, `blocked`, `review`): `mp note <WP> <slug> --from <ID>` and design around the gap. Small, isolated helpers you need may live inside your own folder.
   - Never adopt legacy PHP files or `grocy.openapi.json` (section 12).
7. **Check before you merge.** `mp owns-check` (also run by `mp done`) compares `git diff --name-only origin/$INT...HEAD` with your Owns, the always-allowed list and section 6.

## 6. Shared-append files

These few files cannot have a single owner. Only the operations listed here are allowed on them.

| File(s) | Allowed | On a git conflict |
|---|---|---|
| `migration-plan/STATUS.md` | change your own row; add rows for your splits or discovered WPs (section 8) | keep upstream for all other rows, re-apply your change |
| `web/package.json`, `web/pnpm-lock.yaml` | **add** dependencies (`mp pnpm add <pkg>`) and **add** scripts. Never remove, upgrade or downgrade an existing dependency or change an existing script; if one must change, `mp adopt web/package.json` and `mp decide` | take upstream for both files, then re-run `mp pnpm add <your packages>` and re-add your scripts |
| `web/pnpm-workspace.yaml` | **add** `allowBuilds` entries for dependencies you add that need install scripts | keep both sides |
| `web/src/components/ui/*` (shadcn) | add a new component with `pnpm dlx shadcn add <name>`. Never edit an existing file | keep the upstream file |
| `.gitignore`, `web/.gitignore` | append lines | keep both sides |

## 7. Definition of Done (applies to every WP)

1. Every task and acceptance checkbox in the WP file is ticked (`mp done --tick` ticks the open ones; tick only what is true). If something is consciously deferred, it is written down and points to a new `FIX-`/`ADD-` WP.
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
6. **Handoff notes** are written in the WP file (`mp handoff`): what exists, where, public API, deviations, decisions taken, gaps, tips for dependants, in at most ~40 lines (dependants see only the first 60 lines). The **work log** has a line for the session (`mp done --log "…"` or `mp log "…"`). `mp done` refuses without both.
7. User-facing strings are plain English, using the legacy wording where one exists (ADR-011). No `.pot` files.
8. Every deliberate difference from legacy **business logic** (read models, hooks, service behaviour) is listed in the handoff notes and recorded with `mp decide` (non-blocking; the human reviews it later with `mp review`). API shape differences need no record (ADR-011).
9. The STATUS row is `done` (`MODE=direct`) or `review` (`MODE=pr`).

## 7a. ADR-011 rules (apply to every WP)

[ADR-011](decisions/ADR-011-scope-reduction.md) overrides older WP text. A WP's own "Scope changes (ADR-011)" section overrides its tasks.

- **Dropped, do not build:** languages other than English, batteries, tasks, equipment, calendar/iCal, LDAP, label and thermal printing, demo mode, userfields/user entities/user objects, API keys, the OpenAPI endpoint and API docs page, SQLite import, config.php conversion, upgrade from the PHP app. Their flags are forced off and their navigation is hidden.
- **Ignore** task lines about `.po` files, locales, Plural-Forms, Transifex, `i18n-pending`, contract scenarios, golden files, CORS, legacy session/API-key/hash compatibility, or the dropped features above. `mp tick` (and `mp done --tick`) marks them `(not applicable: ADR-011)` instead of ticking them, and `mp done` accepts them; use `--force` for any other line the WP's Scope changes section covers.
- **Keep:** parity of business logic with the fixture snapshots and the SQLite oracle (read models, hooks), legacy field names and paths, the frozen P1-02 contracts.

## 8. Changing the plan

The plan is expected to evolve. Make plan-only changes in separate commits with the prefix `plan:`, pushed to `$INT`. Never mix plan changes with code. (Your own WP file, notes and new WP files on your WP branch are the exception: `mp done` commits them as `<ID>: handoff notes and work log`.)

STATUS.md is the single source of truth for size, release and dependencies. After changing any of them, or adding or splitting WPs, run `mp graph` (regenerates WP headers, phase tables and graphs, waves, RELEASES.md) and `mp lint`. A new WP gets the agent tier as Model and Effort.

### 8.1 Splitting your WP

Split when the WP will clearly take more than about two sessions, or when part of it can move forward independently.

1. Create `<ID>a`, `<ID>b`, … WP files from the template in [work-packages/README.md](work-packages/README.md).
2. Divide the Owns between them. The sets must not overlap.
3. Add their rows to STATUS.md directly below the parent row, with Size, Release and the agent tier as Model/Effort.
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
2. Record it with `mp decide adr-NNN --title "…"`.
3. Apply it only inside your own Owns (plus files you adopt). The human accepts or rejects it later; a rejection becomes a FIX WP.

**Contracts** (`web/src/server/contracts/**`, frozen at GATE-1): additive changes (new exports, new optional fields, wider input types) through `mp adopt` + `mp decide`. Avoid breaking changes (renames, removals, narrower types); if one is unavoidable, it is a Proposed ADR, and you update every consumer that is not owned by a live WP in the same WP.

## 9. Communication and decisions (no waiting for the human)

- **Notes.** `mp note <TO> <slug> --from <ID>` creates `notes/<TO>__<FROM>__<slug>.md` from the template, where `<TO>` is a WP id or `ALL`. `mp done` regenerates `notes/DIGEST.md` from the ALL notes and commits it with your work.
  - The owner of `<TO>` (or the next agent to claim it) resolves the note: they append a "Resolution" section and set `Status: resolved`.
  - Never delete notes.
- **Legacy behaviour questions** are answered by the oracle, not by guessing (section 4b): `mp oracle`, `mp fixture`, `mp sqlite`, `mp php`, `mp page`.
- **Decide and log.** Agents never wait for the human. When a choice is not settled by the brief, decide by this rule and continue:
  1. legacy behaviour as the oracle and fixtures show it;
  2. the plan and the ADRs;
  3. the simplest option that keeps business-logic parity and the frozen contracts.

  Record every non-obvious choice, deliberate difference from legacy, adopted file or Proposed ADR with `mp decide <slug> --title "…"` (decision on stdin). It writes `notes/HUMAN__<ID>__<slug>.md` with `Status: decided`; the human reviews them later with `mp review` and overrules through a FIX WP. Mention the decisions in your handoff notes.
- **Stuck.** Only when a WP cannot be finished after two honest attempts (not merely because a question is open): commit and push your WIP, then `mp release <ID> --stuck --reason "<what failed, what you tried>"`. The WP goes back to `todo` with its branch kept, a blocking note to HUMAN is written, and `mp next` skips the WP until the human resolves the note. Then continue with `mp next`.
- `mp block` / `mp touch` still exist for a short wait on a dependency's agent; prefer a note and designing around the gap.

## 10. Completing and merging

```bash
node migration-plan/tools/mp fmt                       # prettier on the web files you changed; commit
node migration-plan/tools/mp handoff <<'EOF'
…handoff notes…
EOF
node migration-plan/tools/mp done --tick --log "<what was done>"   # from your wp/<ID>-… branch
```

`mp done` ticks open boxes (`--tick`), adds the work-log line (`--log`), regenerates the notes digest, commits your WP file and notes, checks handoff notes, work log, boxes and stub markers, rebases on `origin/$INT`, runs the ownership check and `mp check`, pushes the WP branch, then:

- **`MODE=direct`:** fast-forwards `$INT`, sets your row to `done` and pushes (retrying if `$INT` moved).
- **`MODE=pr`:** sets your row to `review`; open a PR into `$INT` titled `<ID>: <title>`. The human merges and sets `done`.

If it fails, fix what it reports (rebase conflicts: resolve, `git rebase --continue`) and run it again. `--no-check` is only for WPs that change nothing under `web/`. Commit messages on WP branches use `<ID>: <imperative summary>` with the trailer `Agent: <agent>`.

## 11. Session hygiene

Context windows end. Leave the WP resumable at all times.

- Commit and push your WP branch often. WIP commits are fine on WP branches.
- After `mp done`: under ~40 % context used, `mp next`; otherwise report and end the session.
- At ~65 % context in the middle of a WP: commit, push, `mp log "<state; exact next step>"`, commit, `mp release <ID>`. The row goes back to `todo` with the branch kept; the next agent's `mp next` continues from it.
- Keeping a claim across sessions is possible (`mp touch <ID>` daily), but releasing is preferred: agent ids change between sessions.
- **Stale claims.** A claim is stale when it was made at least 2 days ago and its WP branch has had no push for 24 h (the session died). `mp next` takes stale claims over by itself before picking new work (`plan: take over stale <ID>`) and continues from the branch. Never take over a claim any other way.

## 12. Never

- Edit another WP's owned files, or a `done` WP's files, except through sections 5.5 and 5.6 (`mp adopt`).
- Modify legacy PHP, views, migrations, `localization/*.po*` or `grocy.openapi.json`. The exceptions are P8-06 and accepted ADRs.
- Force-push `$INT`, or rewrite history that others may have pulled.
- Change status rows that are not yours, except to add rows (section 8) or to fix a merge conflict.
- Weaken, skip or delete tests (yours or others') to get green. Write a note instead.
- Make a deliberate change to legacy business logic without recording it (`mp decide`).
- Wait for an answer from the human instead of deciding (section 9).

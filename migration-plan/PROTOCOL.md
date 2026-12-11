# Agent protocol

These rules let many agents work at the same time without doing the same work twice or editing the same file. They are mandatory. If a rule blocks you, write a note to the human (section 9). Do not work around a rule.

Placeholders used below: `$INT` is the integration branch and `$MODE` is the merge mode, both from [README.md](README.md) "Project settings". `<ID>` is a WP id such as `P2-05`. `<agent>` is your agent id.

---

## 1. Identity

- When your session starts, pick an agent id: `agent-` followed by 4 random hex characters (for example `agent-7f3a`), or your session name if it is unique.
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

1. Sync the integration branch: `git fetch origin $INT && git checkout $INT && git pull --ff-only origin $INT`.
2. Read every note addressed to `ALL` in `notes/` that is not marked `resolved`.
3. List the ready WPs in [STATUS.md](STATUS.md). Rank them:
   1. lowest phase number,
   2. then WPs on the critical path ([phases/README.md](phases/README.md)),
   3. then WPs that unblock the most other WPs (the "Unblocks" row in the WP file).
4. Take the first one. If no WP is ready, tell the human so and stop. Never start a WP before its dependencies are done, not even "partially".

## 4. Claiming (git is the lock)

Pushing the STATUS row to `$INT` is the lock. If two agents claim the same WP, the second push fails, and that agent loses.

```bash
# on $INT, clean working tree
# 1. edit ONLY your WP's row in migration-plan/STATUS.md:
#    Status=in-progress | Owner=<agent> | Branch=wp/<ID>-<slug> | Updated=<YYYY-MM-DD>
git add migration-plan/STATUS.md
git commit -m "plan: claim <ID>" -m "Agent: <agent>"
git push origin $INT
```

If the push is rejected:

```bash
git pull --rebase origin $INT
```

- **Conflict on your WP's row**, and the upstream row is no longer `todo`: you lost the race. Run `git rebase --abort && git reset --hard origin/$INT`. This discards only your claim commit. Go back to section 3.
- **Conflict on other rows only.** Git conflicts on neighbouring lines too. Keep the upstream version of every other row plus your own row change, then `git add`, `git rebase --continue` and push again.

After a successful push:

```bash
git checkout -b wp/<ID>-<slug>
```

Then read everything listed under "Read first" in your WP file, the handoff notes of every dependency WP, and every note in `notes/` addressed to `<ID>`.

If your environment cannot push to `$INT` (for example, you may only push to one pre-assigned branch), do not claim. Tell the human in chat and stop.

## 5. Ownership

1. **Owns = exclusive write scope.** While your WP is `in-progress`, you may create, modify and delete files only inside the paths listed under "Owns" in your WP file, plus the always-allowed files below.
2. **Always allowed:**
   - your own row in `STATUS.md`;
   - your own WP file;
   - new files in `notes/`;
   - new WP files and their STATUS rows, when splitting or adding discovered work (section 8);
   - new ADR files with status Proposed;
   - `web/i18n-pending/<ID>.pot`, for genuinely new msgids;
   - the shared-append files in section 6, under the rules given there.
3. **Everything else is read-only for you.** That includes other WPs' files, any file a `done` WP produced, the legacy PHP application (all of `controllers/`, `services/`, `views/`, `public/`, `migrations/`, `localization/`, `routes.php`, …) and `grocy.openapi.json`. The OpenAPI file is the public contract: any change to it needs human approval through an ADR.
4. **Stubs.** P1-02 creates a stub for every future file. The header comment of each stub names its owner WP. A stub belongs to that WP. Replace it; do not create a parallel file.
5. **Frozen after done.** When a WP is `done`, its files may be changed only by:
   - a later WP whose "Owns" explicitly lists the path (handover, for example `vitest.config.ts` passing from P1-01 to P1-12), or
   - a `FIX-NNN` WP (section 8.2).
6. **Need a change in a file you do not own?** Write a note to the owning WP (or to `HUMAN` if that WP is `done`) and design around the gap until it is resolved. Small, isolated helpers you need may live inside your own folder.
7. **Check before you merge.** Run `git diff --name-only origin/$INT...HEAD`. Every path must match your Owns, the always-allowed list or section 6.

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
2. `pnpm -C web check` is green: typecheck, lint, and unit plus integration tests.
3. Parity proven where it applies:
   - read models: parity with snapshots (`expectReadModelParity`);
   - hooks: trigger parity (`expectTriggerParity`);
   - API: contract scenarios recorded against PHP and verified against Next.js;
   - pages: a Playwright smoke test.
4. Nothing unfinished in owned files:
   - no stub marker remains (`grep -r "Not implemented (WP <ID>)" web/` is empty);
   - no `TODO` without a WP/FIX reference;
   - no `console.log` debugging left behind.
5. The ownership diff check (section 5.7) passes.
6. **Handoff notes** are written in the WP file: what exists, where, public API, deviations, gaps, tips for dependants. The **work log** is updated.
7. User-facing strings use existing msgids. Genuinely new msgids go into `web/i18n-pending/<ID>.pot`.
8. Every deliberate behaviour difference from legacy is listed in the handoff notes, and a note to `HUMAN` asks for it to be added to the accepted differences in ADR-003.
9. The STATUS row is `done` (`MODE=direct`) or `review` (`MODE=pr`).

## 8. Changing the plan

The plan is expected to evolve. Make plan-only changes in separate commits with the prefix `plan:`, pushed to `$INT`. Never mix plan changes with code.

### 8.1 Splitting your WP

Split when the WP will clearly take more than about two sessions, or when part of it can move forward independently.

1. Create `<ID>a`, `<ID>b`, … WP files from the template in [work-packages/README.md](work-packages/README.md).
2. Divide the Owns between them. The sets must not overlap.
3. Add their rows to STATUS.md directly below the parent row.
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

- **Notes.** Create `notes/<TO>__<FROM>__<slug>.md`, where `<TO>` is a WP id, `HUMAN` or `ALL`. Use the template in [notes/README.md](notes/README.md).
  - The owner of `<TO>` (or the next agent to claim it) resolves the note: they append a "Resolution" section and set `Status: resolved`.
  - Never delete notes.
- **Blocked.** If you cannot continue because of a question or a missing dependency behaviour:
  1. Write the note.
  2. Set your row to `blocked` and push the row change.
  3. Push your WIP branch.
  4. If the block will be long, release the WP instead (section 11).
- **Questions about legacy behaviour** are answered by running the oracle (P0-01, P0-03), not by guessing. If the oracle is not available yet, write the question down in your work log and in a note to `HUMAN`.

## 10. Completing and merging

```bash
git fetch origin $INT
git rebase origin/$INT                           # on wp/<ID>-…
pnpm -C web install && pnpm -C web check         # plus contract/e2e suites your WP touches
git diff --name-only origin/$INT...HEAD          # ownership check (section 5.7)
```

- **`MODE=direct`:**
  ```bash
  git checkout $INT && git pull --ff-only origin $INT
  git merge --ff-only wp/<ID>-…
  # edit your STATUS row: done + date; commit "plan: <ID> done"
  git push origin $INT
  ```
  If the push is rejected, rebase the WP branch again, re-run the checks and retry.
- **`MODE=pr`:** push the WP branch, open a PR into `$INT` titled `<ID>: <title>`, and set your STATUS row to `review` in a `plan:` commit on `$INT`. The human merges and sets `done`.

Commit messages on WP branches use `<ID>: <imperative summary>` with the trailer `Agent: <agent>`.

## 11. Session hygiene

Context windows end. Leave the WP resumable at all times.

- Commit and push your WP branch often. WIP commits are fine on WP branches.
- End every session with a work-log line: date, agent id, what was done, the exact next step.
- Choose one of these:
  - **Keep the claim.** The WP stays `in-progress`. Update `Updated` in STATUS at least once a day, or the claim goes stale.
  - **Release it.** Set the row back to `todo` with `Owner = —`. Keep `Branch`, so the next agent continues from your WIP branch.
- Only the human reassigns a stale claim (older than 24 h). Never take over another agent's `in-progress` WP.

## 12. Never

- Edit another WP's owned files, or a `done` WP's files, except through section 5.5.
- Modify legacy PHP, views, migrations, `localization/*.po*` or `grocy.openapi.json`. The exceptions are P8-06 and accepted ADRs.
- Force-push `$INT`, or rewrite history that others may have pulled.
- Change status rows that are not yours, except to add rows (section 8) or to fix a merge conflict.
- Weaken, skip or delete tests (yours or others') to get green. Write a note instead.
- Make a deliberate behaviour change to the public API without an accepted ADR.

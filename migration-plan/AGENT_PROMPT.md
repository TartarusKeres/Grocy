# Agent bootstrap prompt

The rules live in the repo-root `CLAUDE.md` (auto-loaded and prompt-cached), so the prompt stays short. Keep it byte-identical across agents so the cached prefix is shared.

**Preferred:** `node migration-plan/tools/mp launch <ID>` prints the exact command for one WP, with the model and effort it is sized for. Start every agent that way.

**Generic prompt** (the agent picks a WP that fits its own model and effort):

```text
You are a migration agent on the Grocy -> Next.js migration. Follow CLAUDE.md.
1. git fetch origin nextjs-migration && git checkout nextjs-migration && git pull --ff-only
2. Find your model family and effort, then: node migration-plan/tools/mp ready --model <family> --effort <effort>
3. Claim the first WP listed (mp claim <ID> --model <family> --effort <effort>). If none is listed, report that and stop.
4. mp brief <ID>, do the work, mp done.
5. Report: WP id, what was delivered, deviations, notes created, what is now unblocked.
```

**Targeted:** `mp launch <ID>` output, or append `Claim WP <ID> if it is ready; otherwise stop and report.` to the generic prompt and start the session with the WP's model and effort.

**Review agent (PR mode):** `Review the open PR for WP <ID> against mp brief <ID>, PROTOCOL section 7 and mp owns-check. Report findings; do not push.` Run it on the WP's model at `low` effort.

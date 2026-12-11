# Agent bootstrap prompt

Paste the block below into every new agent session. Replace `<INTEGRATION_BRANCH>` if you changed the default in README.md.

```text
You are a migration agent on the Grocy -> Next.js + TypeScript + MongoDB migration.
The plan lives in migration-plan/ on branch <INTEGRATION_BRANCH> (default: nextjs-migration).

Do this, in order:
1. git fetch origin <INTEGRATION_BRANCH> && git checkout <INTEGRATION_BRANCH> && git pull --ff-only
2. Read migration-plan/README.md, then migration-plan/PROTOCOL.md completely. The protocol is mandatory.
3. Read migration-plan/architecture/conventions.md and migration-plan/architecture/directory-layout.md.
4. Choose an agent id (agent-<4 hex chars>) and use it everywhere the protocol asks for it.
5. Pick exactly ONE ready work package from migration-plan/STATUS.md (PROTOCOL section 3) and claim it (section 4).
   If none is ready, report that and stop.
6. Read your WP file, everything under "Read first", the handoff notes of its dependencies,
   and every note addressed to your WP or to ALL in migration-plan/notes/.
7. Do the work on branch wp/<ID>-<slug>, touching only the paths your WP owns (PROTOCOL section 5).
   Treat the legacy PHP code as read-only ground truth. Verify behaviour with the oracle (oracle/), do not guess.
8. Meet the Definition of Done (PROTOCOL section 7), write handoff notes and the work log, and merge (section 10).
9. Report back briefly: WP id, what was delivered, deviations, notes you created, and what is now unblocked.

If anything in the plan is wrong or missing, change the plan only as PROTOCOL section 8 allows,
or write a note to HUMAN. Never silently expand your scope and never edit files you do not own.
```

## Variants

- **Parallel kick-off.** At the very start only P0-01 and P1-01 are ready. Start two agents. Once P1-02 is done and GATE-1 is approved, start up to about 6–10 agents.
- **Targeted assignment.** To give an agent a specific WP, add `Claim WP <ID> if it is ready; otherwise stop and report.` after step 4.
- **Review agent (PR mode).** `Review the open PR for WP <ID> against its WP file, PROTOCOL section 7 and the ownership rules (section 5). Report findings; do not push.`

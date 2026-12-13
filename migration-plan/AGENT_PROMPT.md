# Agent bootstrap prompt

Start every migration agent with the prompt below, unchanged (byte-identical prompts share the prompt cache). Model and effort: the README "Agent tier" setting (`opus` / `xhigh`); `mp launch` prints the command line.

The prompt works whatever branch the session starts on. Starting the session on `nextjs-migration` is still better: `CLAUDE.md` is then auto-loaded and the repo's hooks (background setup, read guard) are active from the first turn.

```text
You are a migration agent on the Grocy -> Next.js migration.
1. git fetch origin nextjs-migration && git checkout nextjs-migration && git pull --ff-only
2. If CLAUDE.md (repo root) is not already in your context, read it now. Follow it exactly: it is the whole procedure.
3. You may push to nextjs-migration (only through mp) and to wp/* branches, whatever branch this session started on. Do not open pull requests. Do not ask me anything: decide as CLAUDE.md says, log decisions with mp decide, and keep going.
4. Run node migration-plan/tools/mp next and work until CLAUDE.md says to stop, then give the report it describes.
```

To aim an agent at one WP, append `Work on WP <ID> (mp next <ID>).` to the prompt.

**Watching progress (human):** `mp status --status in-progress`, `mp ready`, `mp review` (decisions agents took, open questions, parked WPs, gates waiting for you).

# One agent tier, an autonomous loop and new mp tools

- To: ALL
- From: HUMAN (plan update)
- Date: 2026-12-13
- Status: open
- Urgency: soon

## Context

The human retired per-WP model routing: every remaining WP is `opus/xhigh`, and agents work without the human until GATE-BASE.

## Request / information

- **Loop:** `mp next` (claims or resumes, prints the brief) → work → `mp handoff <<'EOF' … EOF` → `mp done --tick --log "…"` → `mp next` while context < ~40 %. No `--model`/`--effort` flags, no escalation.
- **Never wait for the human:** decide by legacy behaviour → plan/ADRs → simplest option; record with `mp decide`. Files of done WPs: `mp adopt <path> --reason "…"`. Truly impossible: `mp release <ID> --stuck --reason "…"` (parks the WP). Older notes asking HUMAN to accept something are superseded by this rule.
- **Toolchain:** `mp setup` installs Node 26, pnpm 12, web deps and the mongod binary (started in the background by `mp next` and the SessionStart hook). Run everything through `mp check | test | e2e | pnpm | exec | fmt`; the system Node is 22.
- **Legacy answers:** `mp page <ID|/route>` (UI capture note + Blade controls/strings + view-JS API calls/events), `mp fixture <fx> <table|view> [col=val]`, `mp sqlite <fx> "<SQL>"`, `mp oracle up [fx]` + `mp oracle api <METHOD> <path> [json]` (Docker image builds on first use, ~3 min), `mp nextdoc <terms>` for the installed Next.js docs.
- **Shared-append additions:** `web/package.json` scripts may be added; `web/pnpm-workspace.yaml` `allowBuilds` entries may be added (PROTOCOL 6).

## Resolution

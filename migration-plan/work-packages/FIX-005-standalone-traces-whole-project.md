# FIX-005 · Stop `next build` tracing the whole project into the standalone output

| | |
|---|---|
| Phase | [7 – Data migration & ops](../phases/phase-7-data-migration-ops.md) |
| Size | S |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | FIX for P2-21 (`info.ts`), found by FIX-004 during the real Docker build |

## Goal

`next build` warns: "Dynamic filesystem access causes tracing of the whole project" at `readdir(directory)` in `getChangelog` (`web/src/server/services/system/info.ts`, imported by `/about` and `/api/system/time`). As a result `.next/standalone` (and the Docker image, `/app` ≈ 96 MB) contains `src/`, configs, `docs/`, `i18n-pending/` and other project files the server never needs. Make the build trace only what the server needs, without changing behaviour.

## Owns (exclusive write scope)

- `web/src/server/services/system/info.ts`

## Read first

- FIX-004 handoff (Docker build commands for the sandbox, verification steps) and decision `fix-004-docker-app-root-context`
- `mp nextdoc turbopackIgnore` / output file tracing (`outputFileTracingExcludes`)

## Tasks

- [ ] Mark the dynamic filesystem calls in `info.ts` (`readdir` in `getChangelog`; check `readFile` in `getInstalledVersion` and the changelog file reads too) so Turbopack does not trace them, e.g. `readdir(/* turbopackIgnore: true */ directory)`. The files come from `GROCY_APP_ROOT` at runtime (FIX-004), never from the trace. Keep the change minimal; record the choice with `mp decide` if it is anything other than the ignore comment.
- [ ] Confirm `next build` no longer prints the warning, and `.next/standalone` no longer contains `src/` (compare the file list / size before and after).

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] `next build` prints no "Dynamic filesystem access" warning for `info.ts`.
- [ ] Verified with a real Docker build (see project tips and FIX-004's handoff): `/app` in the image has no `src/`, is smaller than before (report both sizes), and with the compose stack up `GET /api/system/info` returns 200 with the `version.json` version and `/about?tab=changelog` lists the changelog entries after login.
- [ ] `pnpm dev` and the bare-Node standalone run (`GROCY_APP_ROOT`) still serve `/api/system/info`; `info.test.ts` passes.

## Notes & pitfalls

- Do not touch the Dockerfile or `.dockerignore` (FIX-004's files) unless the trace fix truly needs it; adopt them then.
- If another module also causes whole-project tracing, the build lists it in the same warning: fix it the same way (adopt the file) or note it.

## Handoff notes

## Work log

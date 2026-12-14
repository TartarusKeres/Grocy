# Docker image gets version.json and changelog/ via a named build context

- To: HUMAN
- From: FIX-004 (agent-028e)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
The image takes version.json and changelog/ from a second, named build context `app-root` (the repo root): `docker build --build-context app-root=.. .` from web/, and compose `additional_contexts: { app-root: .. }` (Compose >= 2.17). The runtime stage copies only those two paths to /app and sets GROCY_APP_ROOT=/app, so appRootPath() no longer depends on the cwd; info.ts is unchanged.

Rejected: moving the build context to the repo root (would need a large .dockerignore to keep the legacy PHP, localization/ and grocy.openapi.json out, and every COPY path changes); embedding the version at build time (changes info.ts, and the changelog still needs the files).

BuildKit transfers only the referenced paths of a named context, so the repo root is not sent to the daemon. When P8-06 moves changelog/ (and version.json) into web/, it can drop the named context and COPY them from the main context; GROCY_APP_ROOT=/app stays.

Also: web/.dockerignore now excludes **/testing.ts(x). These test-only helper modules import tests/ (already excluded), which made `next build`'s type check fail inside the image. Nothing outside tests imports them.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

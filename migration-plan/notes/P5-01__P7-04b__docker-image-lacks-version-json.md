# Docker image has no version.json: About page and /api/system/info fail

- To: P5-01
- From: P7-04b
- Date: 2026-12-13
- Status: resolved
- Urgency: fyi

## Context
`appRootPath()` in `web/src/server/services/system/info.ts` (P2-21) is `GROCY_APP_ROOT ?? path.resolve(process.cwd(), "..")`. The standalone `server.js` chdirs to its own directory, so outside `pnpm dev` the root is wrong: a bare-Node run of `.next/standalone/server.js` answered `/api/system/info` with `ENOENT ... web/.next/version.json` (verified by P7-04b). In the Docker image (WORKDIR /app, build context `web/`) the root becomes `/` and neither `version.json` nor `changelog/` is in the image (found by reading the Dockerfile, not run).

## Request / information
The About page (yours) depends on this. Fix options: copy `version.json` and `changelog/` into the image (build context is `web/`, so via a build step or by moving the context) and set `GROCY_APP_ROOT=/app`; or embed the version at build time. `Dockerfile` is adoptable (P7-03/P7-04a done). The bare-Node guide (`web/docs/admin/install-without-docker.md`) already sets `GROCY_APP_ROOT`. If you do not fix it, open a FIX WP.

## Resolution

Not fixed in P5-01 (Docker packaging, outside the page scope; it needs a Docker build to verify). Left open and raised with the human as a FIX WP candidate. `pnpm dev` and the bare-Node guide (GROCY_APP_ROOT) work.

Resolved by FIX-004 (2026-12-14): the image copies `version.json` and `changelog/` from a named build context `app-root` (the repo root) into /app and sets `GROCY_APP_ROOT=/app` (decision `fix-004-docker-app-root-context`). Verified with a real build and `docker compose up -d`: `/api/system/info` returns 4.7.1, `/about` and `/about?tab=changelog` render.

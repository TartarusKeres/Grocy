# FIX-004 · Ship version.json and changelog/ in the Docker image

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
| Origin | FIX for P7-03 (Dockerfile), found by P7-04b; left open by P5-01 (note `P5-01__P7-04b__docker-image-lacks-version-json`) |

## Goal

Make the About page (`/about`, both tabs) and `GET /api/system/info` work inside the Docker image. Today `appRootPath()` (`web/src/server/services/system/info.ts`) resolves to `/` in the container and the image contains neither `version.json` nor `changelog/` (both at the repo root, outside the `web/` build context), so both fail with ENOENT. `pnpm dev` and the bare-Node guide (`GROCY_APP_ROOT`) already work and must keep working.

## Owns (exclusive write scope)

- `web/Dockerfile`
- `web/.dockerignore`
- `web/docker-compose.yml`
- `web/docker/README.md`
- `web/docs/deploy.md`
- `migration-plan/notes/P5-01__P7-04b__docker-image-lacks-version-json.md`

## Read first

- `migration-plan/notes/P5-01__P7-04b__docker-image-lacks-version-json.md` (the defect, fix options)
- `web/src/server/services/system/info.ts` (`appRootPath`, `getInstalledVersion`, `getChangelog`)
- Handoff notes of P7-03, P7-04a, P7-04b; notes `HUMAN__P7-04a__docker-build-skips-gen-api`, `HUMAN__P7-03__docker-no-localization-no-spec-in-image`
- P8-06 task "Move ... `changelog/` ... into `web/`": the fix must not get in its way (prefer a mechanism P8-06 can simplify, not one it must undo).

## Tasks

- [x] Get `version.json` and `changelog/` into the runtime image without pulling the whole repo into the build context. Preferred: a named build context for the repo root (`docker build --build-context app-root=.. ...`, compose `additional_contexts: { app-root: .. }`) and `COPY --from=app-root version.json changelog/ ...`; alternatively move the build context to the repo root with a tight `.dockerignore`. Record the choice with `mp decide`.
- [x] Set `GROCY_APP_ROOT` in the runtime stage to the directory holding them (e.g. `/app`), so `appRootPath()` does not depend on the cwd. Do not change `info.ts` unless that is impossible (owned by done P2-21: adopt it then).
- [x] Update every documented `docker build` / `docker compose` command (`web/docker/README.md`, `web/docs/deploy.md`, the Dockerfile header comment) to the new invocation.
- [x] Set the note's Status to `resolved` with a Resolution line, on the WP branch before `mp done`.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Verified with a real Docker build (see project tips: in the cloud sandbox start `dockerd`, build with `--network host`, a Node base image that trusts the proxy CA, and the proxy as build args; `docker compose up --build` fails there, so build first, then `up -d`): the image contains `version.json` and `changelog/`; with the compose stack up, `GET /api/system/info` returns 200 with the `version.json` version, and `/about` and `/about?tab=changelog` render (changelog entries listed) after login. Paste the commands and results in the handoff.
- [x] `pnpm dev` and the bare-Node standalone run (`GROCY_APP_ROOT` as in `web/docs/admin/install-without-docker.md`) still serve `/api/system/info`.
- [x] Documented build commands match the Dockerfile (a fresh reader can build the image from the docs alone).

## Notes & pitfalls

- The build context is `web/` on purpose (P7-03): do not copy the legacy PHP, `localization/` or `grocy.openapi.json` into the image.
- `.dockerignore` excludes tests; `info.test.ts` reads repo-root files, which is fine (tests are not in the image).

## Handoff notes

**What exists:** `web/Dockerfile` runtime stage copies `version.json` and `changelog/` from a named build context `app-root` (repo root) into `/app` and sets `GROCY_APP_ROOT=/app`. `web/docker-compose.yml` passes it via `additional_contexts: { app-root: .. }` (Compose >= 2.17). `info.ts` unchanged. Docs: Dockerfile header, `web/docker/README.md` (plain `docker build` commands), `web/docs/deploy.md` (requirement + troubleshooting).

**Invocation:** from `web/`: `docker build -t grocy-web:latest --build-context app-root=.. .` (add `--build-arg GROCY_BASE_PATH=/grocy` for a sub-path); `docker compose up -d --build` unchanged. Without the context the build fails with "pull access denied" (Docker treats `app-root` as an image).

**Deviation:** `web/.dockerignore` now also excludes `**/testing.ts(x)`: test-only helpers that import `tests/` broke `next build`'s type check in the image (4 TS2307 errors). Nothing outside tests imports them.

**Decisions:** `fix-004-docker-app-root-context`. Note `P5-01__P7-04b__docker-image-lacks-version-json` resolved.

**Verification (sandbox, 2026-12-14):**
- `docker build --network host --build-arg NODE_IMAGE=node-ca:26 --build-arg HTTPS_PROXY=… --build-arg HTTP_PROXY=… --build-context app-root=.. -t grocy-web:latest .` → exit 0; `[context app-root]` transferred only the referenced files.
- In the image: `GROCY_APP_ROOT=/app`, `/app/version.json` = 4.7.1, `/app/changelog` 85 files.
- `docker compose up -d` → both healthy; after login as admin: `GET /api/system/info` 200 `{"Version":"4.7.1","ReleaseDate":"2026-09-04"}`; `/about` 200 (Version 4.7.1, MongoDB 8.3.18, DB 261); `/about?tab=changelog` 200, 83 "Version x" entries (4.7.1, 4.7.0, 4.6.0 …).
- `pnpm dev` (port 3123): `/api/system/info` 200, 4.7.1.
- Bare-Node standalone (image's /app copied out, its version.json/changelog removed, `GROCY_APP_ROOT=<repo root>`, cwd /tmp): `/api/system/info` 200, 4.7.1.

**Tips / follow-ups:** `next build` warns that `readdir` in `info.ts` (`getChangelog`) "causes tracing of the whole project", so the standalone output (and image, 96 MB /app) contains `src/`, configs, docs. Not in FIX-004's scope (info.ts owned by P2-21); a `/*turbopackIgnore: true*/` comment on that call would fix it. P8-06 can drop the named context once `changelog/` and `version.json` live in `web/`.

## Work log

- 2026-12-14 · agent-028e · Docker image ships version.json and changelog/ via named build context app-root; GROCY_APP_ROOT=/app; docs updated; .dockerignore excludes testing.ts helpers; verified with real build + compose

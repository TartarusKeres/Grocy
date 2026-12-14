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

- [ ] Get `version.json` and `changelog/` into the runtime image without pulling the whole repo into the build context. Preferred: a named build context for the repo root (`docker build --build-context app-root=.. ...`, compose `additional_contexts: { app-root: .. }`) and `COPY --from=app-root version.json changelog/ ...`; alternatively move the build context to the repo root with a tight `.dockerignore`. Record the choice with `mp decide`.
- [ ] Set `GROCY_APP_ROOT` in the runtime stage to the directory holding them (e.g. `/app`), so `appRootPath()` does not depend on the cwd. Do not change `info.ts` unless that is impossible (owned by done P2-21: adopt it then).
- [ ] Update every documented `docker build` / `docker compose` command (`web/docker/README.md`, `web/docs/deploy.md`, the Dockerfile header comment) to the new invocation.
- [ ] Set the note's Status to `resolved` with a Resolution line, on the WP branch before `mp done`.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Verified with a real Docker build (see project tips: in the cloud sandbox start `dockerd`, build with `--network host`, a Node base image that trusts the proxy CA, and the proxy as build args; `docker compose up --build` fails there, so build first, then `up -d`): the image contains `version.json` and `changelog/`; with the compose stack up, `GET /api/system/info` returns 200 with the `version.json` version, and `/about` and `/about?tab=changelog` render (changelog entries listed) after login. Paste the commands and results in the handoff.
- [ ] `pnpm dev` and the bare-Node standalone run (`GROCY_APP_ROOT` as in `web/docs/admin/install-without-docker.md`) still serve `/api/system/info`.
- [ ] Documented build commands match the Dockerfile (a fresh reader can build the image from the docs alone).

## Notes & pitfalls

- The build context is `web/` on purpose (P7-03): do not copy the legacy PHP, `localization/` or `grocy.openapi.json` into the image.
- `.dockerignore` excludes tests; `info.test.ts` reads repo-root files, which is fine (tests are not in the image).

## Handoff notes

## Work log

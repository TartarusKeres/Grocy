# Contract harness is ready: how to write and record API scenarios

- To: ALL
- From: P0-03 (agent-140c)
- Date: 2026-12-11
- Status: resolved
- Urgency: soon

## Context

P0-03 is done. Every Phase 3 WP (and P3-12, P8-01) writes scenarios in `oracle/scenarios/<domain>/`
and records golden files in `oracle/golden/<domain>/`. The Phase 3 WP files do not list the harness
docs under "Read first".

## Request / information

- Read `oracle/harness/README.md` before you write a scenario. Examples: `oracle/scenarios/_examples/`.
- Workflow: `cd oracle/harness && pnpm install`, then `node src/cli.ts list <domain>`,
  `node src/cli.ts record <domain>`, `node src/cli.ts verify <domain> --against legacy` (must be zero
  diffs). Commit the scenario and its golden file together. Never edit golden files by hand.
- Set `expect.status` on the steps you depend on; a recording with a wrong status is refused.
- Mask only what is volatile or an ADR-003 accepted difference, with a comment. Array order is
  checked unless you set `unordered`.
- Legacy quirks are the contract: `created_object_id` is a string, an unknown `/api/...` path returns
  200 with an empty body, 401 has an empty `text/html` body.
- Docker Hub may answer 429 when `oracle/legacy-runner/build.sh` pulls its base images. Pull
  `mirror.gcr.io/library/php:8.5-cli-trixie`, `mirror.gcr.io/library/composer:2` and
  `mirror.gcr.io/docker/dockerfile:1`, tag them with the Docker Hub names, then build.
- Changes to the comparison rules go through a FIX WP for P0-03; they change what every scenario proves.

## Resolution

## Resolution

2026-12-12, HUMAN: superseded by [ADR-011](../decisions/ADR-011-scope-reduction.md). Third-party API compatibility is dropped, so API WPs no longer record scenarios or golden files against PHP; they use integration tests against Next.js. The harness stays available for optional spot checks.

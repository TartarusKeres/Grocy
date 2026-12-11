# Contract harness (record & verify)

Replays API **scenarios** (YAML) against a target and either **records** golden responses (target =
legacy PHP through [`../legacy-runner/`](../legacy-runner/README.md)) or **verifies** a target (the
Next.js app) against them. This is how ADR-003 ("full REST API compatibility") is checked. Built in
P0-03; overview of `oracle/`: [../README.md](../README.md).

The harness is a standalone package (own `package.json`, independent of `web/`). Node runs the
TypeScript sources directly (type stripping, Node >= 22.18; the repo uses Node 26), so there is no
build step.

```bash
cd oracle/harness
pnpm install

# record golden files against legacy PHP (starts/stops the runner, Docker or local PHP 8.5)
node src/cli.ts record _examples

# self-check: verify the golden files against legacy PHP again (must be zero diffs)
node src/cli.ts verify _examples --against legacy

# verify against another implementation, reset by a command (see "Reset hook")
node src/cli.ts verify _examples --reset-cmd 'path/to/reset-hook.sh'

# validate scenarios without running them
node src/cli.ts list _examples
```

`pnpm record …` / `pnpm verify …` are aliases. `node src/cli.ts --help` lists all options.

## Commands

| Command         | What it does                                                                                                                                                                                                                                                                                               |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `record <sel>…` | For each scenario: `reset.sh <fixture> <port>` with `ORACLE_NOW=<now>` and the scenario's `GROCY_*` overrides, run the steps, write `oracle/golden/<domain>/<name>.json`. A scenario whose `expect` or `capture` fails is **not** written. The runner is stopped at the end (`--keep-running` to keep it). |
| `verify <sel>…` | For each scenario: reset the target, run the steps, compare with the golden file. Exit code 1 if anything differs.                                                                                                                                                                                         |
| `list <sel>…`   | Validate scenario files and print them with their golden path.                                                                                                                                                                                                                                             |

A selector `<sel>` is a scenario file, a directory (recursive), or a domain under `oracle/scenarios/`
(`_examples`, `stock`, …). Files and folders starting with `.` are skipped.

| Option                                  | Meaning                                                                                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `--port <n>`                            | Legacy runner port (default `$ORACLE_PORT` or `8111`). Use different ports to run several harnesses in parallel.                            |
| `--keep-running`                        | Leave the legacy runner up after the run (to inspect it with `../legacy-runner/api.sh`).                                                    |
| `--against legacy\|command\|static`     | Verify target. Default: `command` if `--reset-cmd` / `$HARNESS_RESET_CMD` is set, else `static` if `--base-url` is given.                   |
| `--reset-cmd <cmd>`, `--stop-cmd <cmd>` | Command target: reset hook (per scenario) and stop hook (once at the end). Env: `$HARNESS_RESET_CMD`, `$HARNESS_STOP_CMD`.                  |
| `--base-url <url>`, `--api-key <key>`   | Static target: an already running server. **No reset** between scenarios, so only read-only scenarios are meaningful. For development only. |
| `--golden-dir <dir>`                    | Golden directory for scenario files outside `oracle/scenarios/`.                                                                            |
| `--allow-stale`                         | Verify even if the scenario file changed since it was recorded.                                                                             |
| `--report <file>`                       | Verify: write a JSON report (all outcomes and diffs).                                                                                       |
| `--verbose`                             | Show the reset commands' stderr.                                                                                                            |

## Scenario format

One YAML file per scenario, in `oracle/scenarios/<domain>/<name>.yaml`. Its golden file is
`oracle/golden/<domain>/<name>.json`. The schema is `src/scenario.ts` (zod; unknown keys are errors).

```yaml
name: Locations create/read/delete # optional, for humans
description: … # optional
fixture: _fresh # required: oracle/fixtures/<name>, or _fresh (fresh install)
now: "2026-01-15 12:00:00" # optional, fake instant (default 2026-01-15 12:00:00, UTC)
env: # optional legacy setting overrides for this scenario
  GROCY_FEATURE_FLAG_STOCK: "true"
auth: default # optional default for all steps (see "Authentication")
mask: [$.some.volatile.field] # optional JSONPath masks for every step
steps:
  - name: create a location # optional; steps are labelled "#<n> <name>"
    method: POST # GET POST PUT PATCH DELETE OPTIONS HEAD
    path: /api/objects/locations # may contain ${vars} and its own ?query
    query: # optional; arrays become repeated parameters
      "query[]": ["name=Pantry", "active=1"]
      order: name:desc
    headers: { X-Custom: value } # optional
    body: { name: Pantry, is_freezer: 0 } # JSON body (Content-Type: application/json is added)
    # rawBody: "not json"                   # or a raw string body (set Content-Type yourself)
    # bodyFile: files/picture.jpg           # or a file relative to the scenario (binary uploads)
    auth: none # optional per-step override
    expect: { status: 200 } # optional; checked when recording AND verifying
    capture: # optional; variables for later steps
      locationId: $.created_object_id #   JSONPath into the JSON body
      where: header:Location #   or a response header
    mask: [$.os] # optional extra masks for this step
    unordered: true # optional; true = every array, or a list of JSONPaths
    compareHeaders: [x-extra-header] # optional; headers to record besides the defaults
    binary: auto # optional: auto | hash | type (see "Binary responses")
afterState: # optional; GET /api/objects/<entity> after the steps
  - locations
  - { entity: stock, query: { "query[]": ["product_id=1"] }, unordered: true, mask: [] }
```

### Variables

`${name}` is replaced in `path`, `query`, `headers`, `body`, `rawBody` and `auth.apiKey`.

- A string that is exactly `${name}` keeps the value's type (a captured number stays a number in a
  JSON body); inside a longer string the value is inserted as text.
- Built-ins: `${apiKey}` (the target's key), `${now}` (scenario instant), `${today}` (its date).
- Captures from earlier steps. An unknown variable is an error. `$${` is a literal `${`.

### Authentication

| `auth`                                 | Sends                                                                                                                  |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `default`                              | `GROCY-API-KEY: <target key>` header (legacy runner: user 1 `admin`)                                                   |
| `none`                                 | nothing (e.g. to check 401)                                                                                            |
| `{ apiKey: <key>, in: header\|query }` | that key (default `${apiKey}`) as header or as the `GROCY-API-KEY` query parameter                                     |
| `{ user: <name>, password: <pw> }`     | logs in once through `POST /login` (form) and sends the session cookies; for other users, create them in earlier steps |

### Fixtures and time

The target is reset before every scenario, so scenarios are independent and can run in any order.
`fixture` is a directory under `oracle/fixtures/` (P0-02) or `_fresh`. The legacy runner's clock
starts at `now` and advances 1 µs per time call, so second-resolution timestamps of rows created by
the scenario equal `now`.

## Golden files

JSON, written by `record`, never edited by hand (re-record instead):

```jsonc
{
  "format": 1,
  "scenario": "oracle/scenarios/_examples/locations-crud.yaml",
  "scenarioSha256": "…",          // verify refuses a golden file whose scenario changed (stale)
  "fixture": "_fresh",
  "now": "2026-01-15 12:00:00",
  "steps": [
    {
      "name": "#1 create a location",
      "request": { "method": "POST", "url": "/api/objects/locations" },   // informational
      "response": {
        "status": 200,
        "headers": { "content-type": "application/json", "access-control-allow-origin": "*" },
        "body": { "kind": "json", "value": { "created_object_id": "3" } }
      }
    }
  ],
  "afterState": { "locations": { "status": 200, "headers": {…}, "body": {…} } }
}
```

Body kinds: `empty`, `json` (detected by content, because legacy does not always label JSON),
`text` (or `text-hash` above 64 KiB), `ics`, `image`, `binary`.

## Normalisation and comparison rules

Applied identically when recording and when verifying (`src/normalize.ts`, `src/compare.ts`):

1. **Semantic JSON equality.** Object key order is ignored. Numbers are compared numerically
   (`1.0 == 1`) with a relative tolerance of 1e-9 (ADR-003 accepted difference 4). Everything else is
   strict: the string `"1"` is **not** the number `1`, `null` is not a missing key, `0` is not `false`.
2. **Array order is significant**, unless the step sets `unordered: true` (all arrays are compared as
   multisets) or `unordered: [<JSONPath>…]` (only those arrays). Same for `afterState` items.
3. **Masked values** (replaced before comparing, also in the golden file):
   - `row_created_timestamp` values `>= now` → `"<created-during-scenario>"` (rows created by the
     scenario; their sub-second time differs between implementations). Rows from the fixture keep
     their value. Note: in a `_fresh` fixture the rows the migrations create also carry `now`.
   - values of the keys `error_details` (ADR-003 accepted difference 1), `api_key`, `session_key`,
     `token`, `access_token` → `"<masked>"` (unless `null`; a key that is present on one side only
     is still a difference);
   - in every string (bodies and headers): the target's origin (`http://127.0.0.1:8111`) →
     `"<base-url>"`, the target's API key → `"<masked>"`, `secret=<x>` query parameters →
     `secret=<masked>`;
   - the scenario's and the step's `mask` JSONPaths → `"<masked>"`.
4. **Headers.** Recorded: `content-type`, `content-disposition`, `cache-control`, `location`,
   `access-control-allow-origin|methods|headers`, plus `compareHeaders`. Only headers present in the
   golden file are compared (legacy sets e.g. `Cache-Control` only on some routes; headers the new
   app adds on top are not part of the contract). Content types are lower-cased and
   `charset=utf-8` is dropped as the default.
5. **Binary responses** (`binary` option):
   - `auto` (default): images (`image/*`) are compared by pixel width/height (PNG, GIF, JPEG, WebP),
     because a different image library re-encodes them; other binaries and long texts by sha256
     and size;
   - `hash`: everything by sha256 (e.g. stored files that must come back byte-identical);
   - `type`: status and content type only.
6. **Calendars** (`text/calendar`): parsed and compared as properties of the calendar and of each
   VEVENT; `PRODID`, `DTSTAMP`, `UID`, `CREATED`, `LAST-MODIFIED` and sub-components (`VALARM`, …) are
   ignored; event order is ignored.
7. Requests carry `User-Agent: grocy-oracle-harness/1` (legacy echoes it in `/api/system/info`).
   Redirects are not followed (`location` is compared instead).

Changing a rule changes what every Phase 3 scenario proves: do it through a FIX WP for P0-03.

## Reset hook (verify against Next.js)

The command target runs a shell command before each scenario. The web side's contract runner
(P1-12, `pnpm -C web test:contract`) provides it. Contract:

- Input (environment): `HARNESS_FIXTURE` (fixture name or `_fresh`), `HARNESS_NOW`
  (`YYYY-MM-DD HH:MM:SS`), `HARNESS_ENV` (the scenario's `GROCY_*` overrides as JSON; they are also
  set as plain environment variables).
- The command must bring the target into the fixture state at that instant (reset MongoDB, set the
  fake clock, apply the overrides, restart if needed) and exit 0.
- Output (stdout): `BASE_URL=<url>` and optionally `API_KEY=<key>` lines (`ORACLE_BASE_URL` /
  `ORACLE_API_KEY` also work, so `reset.sh` itself is a valid hook). Other output is ignored.
- `--stop-cmd` runs once at the end.

Example, verifying against a second legacy runner (this is also how the hook was tested):

```bash
node src/cli.ts verify _examples \
  --reset-cmd 'ORACLE_NOW="$HARNESS_NOW" ../legacy-runner/reset.sh "$HARNESS_FIXTURE" 8112' \
  --stop-cmd '../legacy-runner/stop.sh 8112'
```

## Library use

`src/index.ts` exports the building blocks for P1-12's runner: `findScenarios`, `loadScenario`,
`recordScenarios`, `verifyScenarios`, `runScenario`, `compareRuns`, `formatDiff`, the targets
(`legacyTarget`, `commandTarget`, `staticTarget`, or your own `Target` object with `reset()` and
`dispose()`), and the normalisation helpers (`maskJson`, `compareJson`, `MASK`, …) for snapshot
parity checks. Import them by relative path (`oracle/harness/src/index.ts`); the files are plain
TypeScript with `.ts` import specifiers.

## Writing scenarios (Phase 3)

- One scenario per behaviour, small and named after it. Put shared setup in the fixture, not in long
  step chains.
- Always set `expect.status` on steps you depend on: a recording with a wrong status is refused
  instead of producing a misleading golden file.
- Check `list` first, then `record`, then `verify --against legacy` (must be clean), then commit the
  scenario **and** its golden file together.
- Never edit a golden file by hand, and never mask a field just to get green: a masked field is a
  field nobody checks. Mask only what is volatile or an accepted difference (ADR-003), with a comment.
- Legacy quirks are the contract (e.g. `created_object_id` is a string; an unknown `/api` path returns
  200 with an empty `text/html` body). Do not "fix" them in scenarios.

## Development

```bash
pnpm check        # tsc --noEmit, prettier --check, vitest (unit + a record/verify cycle on a fake server)
```

Source layout: `cli.ts` (command line), `suite.ts` (record/verify loops, golden I/O), `runner.ts`
(one scenario: requests, auth, captures, masking), `verify.ts` (run comparison), `compare.ts`
(semantic diff), `normalize.ts` (masks), `decode.ts`/`ics.ts`/`image.ts` (body decoding),
`scenario.ts` (schema), `jsonpath.ts`, `vars.ts`, `http.ts`, `targets.ts`, `paths.ts`.

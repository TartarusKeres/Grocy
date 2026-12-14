# FIX-005: 18 src files and tsconfig.json still traced into the standalone output

- To: HUMAN
- From: FIX-005 (agent-b173)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
FIX-005 marks the three fs calls in info.ts with /* turbopackIgnore: true */. The whole-project warning is gone and /app in the image went from 96 MB (789 src files, docs, configs) to 84 MB.

18 source files under src/ (src/server/config/*, src/features/master-data/*, src/app/api/system/log-missing-localization/route.ts, about 176 KB) and tsconfig.json are still copied into .next/standalone. They come from the traces of middleware (proxy.ts) and instrumentation.ts (.next/server/{middleware,instrumentation}.js.nft.json), with no build warning. Not caused by info.ts: marking every fs call in server/config/load.ts and components/runtime/custom-html.tsx turbopackIgnore did not change it, and outputFileTracingExcludes { "*": ["./src/**", "./tsconfig.json"] } in next.config.ts (owned by FIX-007, todo) did not remove them either (those two traces are not subject to it). Likely Turbopack's tracing of pino/thread-stream (thread-stream's tsconfig.json is in the same trace).

Decision: accept the leftover. The files are inert (the server never loads .ts sources), cost ~0.2 MB, and removing them needs a change outside FIX-005's Owns with no known working config. A later image-hardening WP may delete /app/src in the Dockerfile runtime stage if it matters.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

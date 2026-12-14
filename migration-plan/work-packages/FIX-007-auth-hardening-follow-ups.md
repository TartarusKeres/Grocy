# FIX-007 · Auth hardening: login throttling, proxy header trust, cookie and response headers

| | |
|---|---|
| Phase | [8 – Verification & cutover](../phases/phase-8-verification-cutover.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
| Release | C |
| Depends on | — |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | FIX for P1-09 (auth), findings M1–M3 of P8-04a (`reports/security-base.md`); all at legacy level, improvements over legacy |

## Goal

Make the internet-facing home-server setup safer than legacy where it costs little: slow down password guessing, trust the reverse-proxy auth header only from the proxy, and send the usual hardening headers.

## Owns (exclusive write scope)

- `web/src/server/auth/login.ts`
- `web/src/server/auth/login-throttle.ts`
- `web/src/server/auth/login-throttle.test.ts`
- `web/src/server/auth/cookies.ts`
- `web/src/server/auth/cookies.test.ts`
- `web/src/server/auth/providers/reverse-proxy.ts`
- `web/next.config.ts`
- `web/docs/deploy.md`

## Read first

- `migration-plan/reports/security-base.md` (findings M1, M2, M3)
- `web/src/server/auth/providers/reverse-proxy.ts`, `web/src/server/auth/cookies.ts`, `web/docker-compose.yml`

## Tasks

- [ ] M1: throttle failed logins per username and per client IP (in-memory, e.g. 5 failures then exponential delay up to a cap; reset on success). Generic "Invalid credentials" message unchanged.
- [ ] M2: optional `REVERSE_PROXY_AUTH_TRUSTED_PROXIES` (CIDR list) setting; when set, the auth header is ignored (401) unless the peer address is in the list. Document in `deploy.md` that with `ReverseProxyAuthMiddleware` the app port must not be reachable except through the proxy (bind `127.0.0.1:8080:8080` in compose).
- [ ] M3: add `Secure` to session cookies when the request is HTTPS (`X-Forwarded-Proto: https` from a trusted proxy, or an https URL); add response headers in `next.config.ts`: `X-Frame-Options: SAMEORIGIN` (or CSP `frame-ancestors 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`. Check the camera scanner and rich-text iframes still work.
- [ ] Record each deviation from legacy with `mp decide`.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Unit tests for the throttle and the trusted-proxy check; `web/tests/security/base/**` passes.

## Notes & pitfalls

- Middleware/proxy runs on every page request: keep the header work in `next.config.ts` `headers()`.

## Handoff notes

## Work log

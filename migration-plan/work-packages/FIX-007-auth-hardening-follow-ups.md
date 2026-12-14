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
- `web/src/server/auth/client-address.ts` (adopted from P1-09: new FIX-007 helpers next to owned auth files)
- `web/src/server/auth/client-address.test.ts` (adopted from P1-09: new FIX-007 helpers next to owned auth files)
- `web/src/server/auth/peer-address.ts` (adopted from P1-09: new FIX-007 helpers next to owned auth files)
- `web/src/instrumentation.ts` (adopted from P2-21: install peer-address stamp; Secure flag where session cookies are written)
- `web/src/server/auth/api-context.ts` (adopted from P1-09: install peer-address stamp; Secure flag where session cookies are written)
- `web/src/app/logout/route.ts` (adopted from P1-09, FIX-006: install peer-address stamp; Secure flag where session cookies are written)
- `web/src/server/contracts/config.ts` (adopted from P1-02: additive setting REVERSE_PROXY_AUTH_TRUSTED_PROXIES (decision fix-007-trusted-proxies))
- `web/src/server/contracts/testing.ts` (adopted from P1-02: additive setting REVERSE_PROXY_AUTH_TRUSTED_PROXIES (decision fix-007-trusted-proxies))
- `web/src/server/config/defaults.ts` (adopted from P1-03: additive setting REVERSE_PROXY_AUTH_TRUSTED_PROXIES (decision fix-007-trusted-proxies))
- `web/src/server/services/system/config.ts` (adopted from P2-21: additive setting REVERSE_PROXY_AUTH_TRUSTED_PROXIES (decision fix-007-trusted-proxies))
- `web/src/server/api/responses.ts` (adopted from P1-08: Cache-Control private (security.md L3); tests for throttle/trusted proxies)
- `web/src/app/api/files/[group]/[fileName]/route.int.test.ts` (adopted from P2-18: Cache-Control private (security.md L3); tests for throttle/trusted proxies)
- `web/src/server/auth/auth.int.test.ts` (adopted from P1-09: Cache-Control private (security.md L3); tests for throttle/trusted proxies)

## Read first

- `migration-plan/reports/security-base.md` (findings M1, M2, M3)
- `web/src/server/auth/providers/reverse-proxy.ts`, `web/src/server/auth/cookies.ts`, `web/docker-compose.yml`

## Tasks

- [x] M1: throttle failed logins per username and per client IP (in-memory, e.g. 5 failures then exponential delay up to a cap; reset on success). Generic "Invalid credentials" message unchanged.
- [x] M2: optional `REVERSE_PROXY_AUTH_TRUSTED_PROXIES` (CIDR list) setting; when set, the auth header is ignored (401) unless the peer address is in the list. Document in `deploy.md` that with `ReverseProxyAuthMiddleware` the app port must not be reachable except through the proxy (bind `127.0.0.1:8080:8080` in compose).
- [x] M3: add `Secure` to session cookies when the request is HTTPS (`X-Forwarded-Proto: https` from a trusted proxy, or an https URL); add response headers in `next.config.ts`: `X-Frame-Options: SAMEORIGIN` (or CSP `frame-ancestors 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`. Check the camera scanner and rich-text iframes still work.
- [x] Record each deviation from legacy with `mp decide`.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Unit tests for the throttle and the trusted-proxy check; `web/tests/security/base/**` passes.

## Notes & pitfalls

- Middleware/proxy runs on every page request: keep the header work in `next.config.ts` `headers()`.

## Handoff notes

**What exists**
- `server/auth/login-throttle.ts`: `LoginThrottle` (begin/succeed/retryAfterMs), `loginThrottleKeys(username, address)`, process-wide `loginThrottle`. Username: 5 free failures, address: 20, then 1 s doubling up to 15 min; throttled attempts refused without a password check (decision `fix-007-login-throttle`).
- `loginWithCredentials(input, env)`: new `input.clientAddress`, `env.throttle` (inject a fresh `LoginThrottle` in tests that make many failed logins); result may carry `throttled: true`. `processLogin()` fills both and sets Secure.
- `server/auth/client-address.ts`: `PEER_ADDRESS_HEADER` (`x-grocy-peer-address`), `normalizeAddress`, `parseTrustedProxies`, `peerAddress(headers)`, `clientAddress(headers, trusted)`.
- `server/auth/peer-address.ts`: `installPeerAddressHeader()`, called from `instrumentation.ts`; overwrites the header with the socket address on every request (decision `fix-007-trusted-proxies`).
- New setting `REVERSE_PROXY_AUTH_TRUSTED_PROXIES` (default `[]`, hidden from `/api/system/config`): when set, the reverse-proxy header from other peers gives an unauthenticated request (401), and X-Forwarded-For from listed proxies names the throttle client.
- `cookies.ts`: `isSecureRequest(headers, url?)`; `nextCookieOptions(change, secure)` / `serializeCookie(change, secure)`. Used by processLogin, `nextCookieWriter`, `/logout` (decision `fix-007-secure-cookie`).
- `next.config.ts` `SECURITY_HEADERS`: X-Frame-Options SAMEORIGIN, nosniff, Referrer-Policy same-origin on every response; `CACHE_CONTROL_CACHED` = `private, max-age=2592000` (decision `fix-007-security-headers`).
- `docs/deploy.md` section 4: bind `127.0.0.1:8080:8080` or no ports with reverse-proxy auth, trusted-proxy setting, X-Forwarded-Proto, framing, throttling.

**Deviations**
- Secure trusts X-Forwarded-Proto from any peer (a forged https only hurts the sender).
- No files upload size limit (security.md L1 stays accepted); no CSP frame-ancestors (files route has its own CSP).

**Tips**
- Unit tests that build requests for the reverse-proxy provider with a trusted list must set `x-grocy-peer-address` themselves.
- e2e: more than 5 wrong logins for one user (without a success between) throttle that user for the server process; restart the dev server.
- Checked in `next dev`: headers present, Secure only with X-Forwarded-Proto https, peer stamp works and forged stamps are overwritten.

## Work log

- 2026-12-14 · agent-efee · Login throttling, REVERSE_PROXY_AUTH_TRUSTED_PROXIES with peer-address stamp, Secure session cookies over HTTPS, security headers, Cache-Control private, deploy docs

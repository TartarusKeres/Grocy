# REVERSE_PROXY_AUTH_TRUSTED_PROXIES: new setting, peer address stamped in instrumentation

- To: HUMAN
- From: FIX-007 (agent-efee)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
New setting (additive contract change in GrocySettings, default []; hidden from /api/system/config like the other REVERSE_PROXY_* settings): addresses/CIDR ranges, IPv4/IPv6, comma- or space-separated. Empty = legacy behaviour (header trusted from any peer).
When set: the reverse-proxy header is ignored unless the TCP peer is in the list; the request is then unauthenticated (401 / login redirect), not a 500. REVERSE_PROXY_AUTH_USE_ENV mode is unaffected (the value is not from the peer). The same list decides when X-Forwarded-For is believed for the login-throttle client address (last entry that is not a trusted proxy); without it, the peer address is used.
Next.js gives route handlers and Server Functions no socket, and its own X-Forwarded-For keeps a client-sent value (`??=`). So `instrumentation.ts` calls `installPeerAddressHeader()` (`server/auth/peer-address.ts`), which wraps `http.Server`/`https.Server` `emit('request')` and overwrites `x-grocy-peer-address` with `socket.remoteAddress`. Checked in `next dev` (header from 127.0.0.1 trusted with list 127.0.0.1, rejected with 10.0.0.0/8; a forged x-grocy-peer-address is overwritten). Missing stamp = unknown peer = not trusted (fail closed).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

# Docker healthcheck accepts any HTTP answer under reverse-proxy auth

- To: HUMAN
- From: P7-04a (agent-98d2)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
With AUTH_CLASS=reverse-proxy every request without the auth header answers 500 (legacy ReverseProxyAuthMiddleware behaviour, P1-09), including /, /login and static icons. The P7-03 healthcheck therefore never passed and Traefik drops unhealthy containers. There is no unauthenticated health route yet, and sending the header would create a user. docker/healthcheck.mjs now reads GROCY_AUTH_CLASS from the environment and, in reverse-proxy mode, treats any HTTP answer as healthy (server up; MongoDB not proven). The deploy guide tells users to set GROCY_AUTH_CLASS as an env variable. A later public health endpoint (system API, P2-21/P3-01) should replace this.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

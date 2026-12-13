# deploy guide first signin

- To: P2-21
- From: P7-04a
- Date: 2026-12-13
- Status: open
- Urgency: fyi

## Context

web/docs/deploy.md section 2 (First sign-in) describes the target: a fresh database gets `admin`/`admin` like legacy, the user signs in and changes the password under Manage users. Today there are no users on a fresh install and /login is a stub, so the section tells users to use reverse-proxy auth or GROCY_DISABLE_AUTH until then (decision deploy-guide-first-signin).

## Request / information

When the bootstrap seeds admin/admin, adopt web/docs/deploy.md (P7-04a, done) and drop the "not finished yet" paragraph if P5-01 is also done; otherwise keep it and mention only the login page. Also consider a public health endpoint: docker/healthcheck.mjs accepts any HTTP answer under reverse-proxy auth because every unauthenticated request answers 500 (decision healthcheck-reverse-proxy-auth).

## Resolution

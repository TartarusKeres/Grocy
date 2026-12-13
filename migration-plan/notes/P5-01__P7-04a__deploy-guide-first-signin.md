# deploy guide first signin

- To: P5-01
- From: P7-04a
- Date: 2026-12-13
- Status: resolved
- Urgency: fyi

## Context

web/docs/deploy.md section 2 (First sign-in) describes the target: a fresh database gets `admin`/`admin` like legacy, the user signs in and changes the password under Manage users. Today there are no users on a fresh install and /login is a stub, so the section tells users to use reverse-proxy auth or GROCY_DISABLE_AUTH until then (decision deploy-guide-first-signin).

## Request / information

When the login page works, verify section 2 on a fresh `docker compose up` (sign in as admin/admin, change the password) and adopt web/docs/deploy.md to remove the "not finished yet" paragraph once P2-21 is also done.

## Resolution

Done by P5-01: web/docs/deploy.md section 2 now describes admin/admin on a fresh database; the "not finished yet" paragraph is gone. Verified with a dev server on an empty MongoDB database (P2-21 bootstrap seeds admin, login page signs in, /about loads), not with a Docker build.

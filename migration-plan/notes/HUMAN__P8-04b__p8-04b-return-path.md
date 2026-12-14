# returnto targets resolved with new URL, not prefix checks

- To: HUMAN
- From: P8-04b (agent-e262)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
Four returnto readers (products query, product form values, stock entry loader, purchase loader) accepted any value starting with "/" but not "//" (two also refused "/\"). Browsers resolve "/\evil.example" and "/<TAB>/evil.example" to "//evil.example", so router.push sent the user off-site after Save/Cancel (open redirect; legacy prefixed U() and was not affected). All now use safeReturnPath from @/lib/return-path: resolve against a fixed origin, keep path+query+hash only when the origin is unchanged. Valid in-app paths are returned unchanged except for dot-segment normalisation. The product page sanitises returnto before it reaches the client form. Guarded by web/tests/security/full/return-paths.test.ts (no bare startsWith("//") checks; every returnto reader uses the helper).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

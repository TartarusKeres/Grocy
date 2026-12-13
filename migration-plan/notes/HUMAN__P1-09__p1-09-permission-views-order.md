# Permission views computed in TypeScript in SQLite's row order

- To: HUMAN
- From: P1-09 (agent-4db4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
permission_tree (recursive CTE), user_permissions_resolved and uihelper_user_permissions are computed in TypeScript from permission_hierarchy, users and user_permissions. Rows come in the order SQLite returns them (FIFO recursion, children by name via the unique name index; permission_tree outer x users inner; permission_hierarchy outer x users inner), verified row-for-row against the empty, demo and edge snapshots. Duplicates in user_permissions_resolved are kept (no DISTINCT in legacy). Parity is tested with a P1-09-local seeding helper (src/server/auth/testing.ts) because P1-12's expectReadModelParity did not exist yet.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

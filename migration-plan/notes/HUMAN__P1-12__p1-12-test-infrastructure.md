# P1-12: fixture seeding, parity helper rules, samples

- To: HUMAN
- From: P1-12 (agent-5365)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- seedFixture loads dump/*.json (rows with '' restored from empty_strings), raw via the native driver (no hooks/validators), counters from grocy.db sqlite_sequence (max with the largest id). Tables of ADR-011 dropped features are emptied, not seeded; `migrations` is not loaded. Indexes are kept (deleteMany, not dropDatabase) so a running server can be reset (Playwright).
- Fixture context: user 1 from the dump, ADMIN, clock frozen at manifest now, user settings = stored rows of user 1 over DEFAULT_USER_SETTINGS (as grocy_user_setting() in the snapshots).
- expectReadModelParity: columns in legacy order on every row, rows as multiset, numbers with 1e-9 relative tolerance, everything else strict (own copy of harness rule 1, no import of oracle/harness because of its .ts-extension imports). Dropped views (batteries_current, tasks_current, userfield_values_resolved) are refused. Read-only DB shared per fixture and worker.
- expectTriggerParity: legacy side = better-sqlite3 on a temp copy of grocy.db with regexp/grocy_user_setting/ceil registered like export.php (PHP bool results become '1'/''). Compares stored values ('' != NULL) in id order; errors compared after stripping the legacy PDO prefix; row_created_timestamp/row_updated_timestamp values >= fixture now are masked on both sides because SQLite uses the real time. Dropped tables are skipped.
- Acceptance samples: tasks_current is dropped (ADR-011), so the read-model sample uses quantity_units_resolved (sensitive to ''/NULL); the trigger sample uses remove_items_from_deleted_shopping_list. Both are it.todo while the registered read model/hook is a stub, and helper self-tests with a hand-written model prove the helpers now.
- Contract runner glue and `pnpm test:contract` dropped by ADR-011 (stub tests/contract/runner/index.ts with the marker).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

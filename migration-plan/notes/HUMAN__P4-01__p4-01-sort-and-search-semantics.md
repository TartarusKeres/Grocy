# DataTable sorting and search semantics

- To: HUMAN
- From: P4-01 (agent-c3bc)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Search: DataTables smart search (whitespace terms, quoted phrases, every term must match some searchable column, hidden and feature-disabled columns included), accent-neutral like legacy `accentNeutralise`, case-insensitive. Sorting: click toggles asc/desc with no unsorted state (DataTables), shift-click adds a column (multi-sort). Comparison is case- and accent-insensitive with natural number order (Intl.Collator en, numeric); numbers compare numerically; empty values sort first. Legacy overrode `string-pre` with accentNeutralise only, which made sorting case-sensitive (uppercase before lowercase); we treat that as an accident and sort case-insensitively. Hidden sort keys (legacy `data-order`/custom-sort spans) are a column's `sortValue`. Grouping keeps legacy's fixed ascending pre-order on the group column, user sort within groups; group collapse state is in memory only, like legacy.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

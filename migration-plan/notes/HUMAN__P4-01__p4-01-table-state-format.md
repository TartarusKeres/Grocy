# DataTable persisted state: new versioned JSON, legacy values ignored

- To: HUMAN
- From: P4-01 (agent-c3bc)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
`datatables_state_<tableId>` stores `{"v":1,"order":[column ids],"hidden":[column ids],"sort":[{"id","desc"}]}`; `datatables_rowGroup_<tableId>` stores `{"v":1,"column":"<id>"|null}`. Column ids replace legacy column indexes, which break whenever a column is added or a feature flag hides one. Legacy values (DataTables stateSave objects, `{"enable":…,"dataSrc":…}`) and broken JSON are ignored: the table uses its defaults and the next user change overwrites the setting. Stored ids that no longer exist are dropped; new columns appear at their default position and default visibility. Search is never persisted (legacy cleared it in stateSaveParams). Reset deletes both settings, like legacy.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

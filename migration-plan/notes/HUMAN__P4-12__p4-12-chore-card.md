# Chore card shows the legacy fields; journal is a plain link

- To: HUMAN
- From: P4-12 (agent-59db)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
The P4-12 task text lists "next estimated" for the chore card, but legacy chorecard.blade.php/js shows only name, description, tracked count, average execution frequency, last tracked (+ contextual timeago) and last done by (only with FEATURE_FLAG_CHORES_ASSIGNMENTS). Rule 1 (legacy behaviour) wins: the card shows exactly those; next_estimated_execution_time stays available in ChoreDetails for pages.
Description: legacy renders nl2br(description) as HTML; the port does the same through RichTextContent (sanitised).
"Chore journal" legacy opens /choresjournal?embedded&chore=<id> in an iframe dialog; the port links to /choresjournal?chore=<id> (no embedded mode in the new UI).
Average frequency uses moment duration().humanize(); added formatDuration to @/lib/format/date (adopted from P1-10), same thresholds as formatRelativeTime.
The API returns tracked_count (legacy) although the OpenAPI schema says track_count; ChoreDetails in chore-card/api.ts types the real key.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

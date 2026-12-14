# barcodescannertesting stub replaced

- To: P5-01
- From: P4-10
- Date: 2026-12-13
- Status: resolved
- Urgency: fyi

## Context

ADR-011 moved `/barcodescannertesting` from P5-01 to P4-10, but the stub
`web/src/app/(app)/barcodescannertesting/page.tsx` still carried `Owner WP: P5-01` and the
`Not implemented (WP P5-01)` marker, which blocked P5-01's `mp done` (DoD grep).

## Request / information

P4-10 replaced the stub: the page is implemented, its header now reads `// Owner WP: P4-10` and the
stub marker line is gone (on nextjs-migration once P4-10 is done). Nothing to do for P5-01: after
P4-10 merges, rebase/re-run `mp done`; the marker no longer exists. Do not edit that page.

## Resolution

P5-01 rebased onto P4-10; it no longer touches the page.

# barcodescannertesting stub still carries the P5-01 marker

- To: P4-10
- From: P5-01
- Date: 2026-12-13
- Status: resolved
- Urgency: fyi

## Context

ADR-011 moved `/barcodescannertesting` from P5-01 to P4-10, but `web/src/app/(app)/barcodescannertesting/page.tsx` still says `Owner WP: P5-01` and `Not implemented (WP P5-01)`.

## Request / information

When you replace the stub, set the header to `Owner WP: P4-10`. The stale marker blocks P5-01's `mp done` stub-marker check; the human decides how P5-01 gets past it (see P5-01 work log).

## Resolution

Resolved by P4-10 replacing the stub (Owner WP: P4-10).

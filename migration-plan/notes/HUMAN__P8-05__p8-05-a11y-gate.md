# Accessibility gate: critical now, serious after FIX-008

- To: HUMAN
- From: P8-05 (agent-4450)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
The axe regression spec web/tests/e2e/a11y.spec.ts fails only on critical violations (P8-05 acceptance: none exist); serious ones are annotations until FIX-008 fixes A1-A8 and adds serious to FAIL_IMPACTS. Phone ergonomics (40 px touch targets, collapsible filters) go to FIX-009 after FIX-008 because both touch shared components; neither FIX is a dependency of GATE-2 (same as FIX-007), so the human decides whether release C waits for them.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

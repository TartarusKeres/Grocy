# Keep modal dropdown menus (accept axe aria-hidden-focus while a menu is open)

- To: HUMAN
- From: FIX-008 (agent-00b6)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
Context: UX review A8. While a Radix DropdownMenu is open (modal by default) the rest of the page is aria-hidden and axe reports `aria-hidden-focus` for focusable elements in it (sidebar links).

Decision: keep `modal` (default) menus and accept the finding. The modal menu traps focus and closes on Escape/outside click returning focus to the menu button, so keyboard users cannot reach the hidden elements and screen readers hide them consistently: this is the WAI-ARIA menu pattern, and the finding is a checker artefact. `modal={false}` would let an outside click both close the menu and activate what is under the pointer, and let Tab leave the open menu, which is worse in the kitchen/store one-handed use. The a11y regression spec scans pages without menus open, so it is unaffected.

Revisit if a real screen-reader pass (VoiceOver/NVDA, suggested in the UX review) shows a problem.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

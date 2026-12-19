# In-page Back/Cancel via an in-app history index; filters replace

- To: HUMAN
- From: ADD-002 (agent-afe7)
- Date: 2026-12-19
- Status: decided
- Urgency: review

## Decision
Back and Cancel on second-level screens (ADD-002): a Back link above the title and Cancel go to ?returnto= (safe), else router.back() when the previous history entry is an app page, else the parent list. In-app history is tracked as an index in history.state (pushState +1, replaceState keeps it) rather than in sessionStorage, so it follows browser back/forward exactly; landing from another site has no index and uses the fallback, so Back and Cancel never leave the app. Filter changes on journals and reports use router.replace. Legacy had no in-page Back (it relied on browser back); this is a deliberate addition because the installed app (display: standalone) has no browser back button.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

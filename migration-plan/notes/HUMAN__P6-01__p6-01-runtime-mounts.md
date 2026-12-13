# Where the P6-01 runtime behaviours mount and small deviations

- To: HUMAN
- From: P6-01 (agent-8251)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- RuntimeBehaviours (auto reload, keep screen on, header clock, dirty-form tracking, manifest link) is mounted in (app)/layout.tsx (adopted from P1-13): the shell had no mount point. The header clock renders through a portal into P1-13's [data-slot=header-clock].
- data/custom_css.html and custom_js.html are injected from the root layout (adopted) so the login page gets them too, like legacy layout.default. CSS is rendered first in <body> (a div is not valid in <head>); JS is inserted with createContextualFragment once per full page load so its scripts run (innerHTML scripts never run). Files are read on every request.
- <link rel="manifest"> only on authenticated pages: /manifest needs a session, so on /login it would only produce a manifest parse error. The title is document.title without " | Grocy"; the start URL is pathname + search (base path included). The data parameter is URL-encoded (legacy did not encode it, which broke on "+").
- Auto reload polls /api/system/db-changed-time only while auto_reload_on_db_change is on (legacy polled always and checked the setting at reload time); the first answer after enabling is the baseline. Same rule otherwise: reload with window.location.reload() when the time moved forward, the user idled >= 50 s, no form.is-dirty and no body.fullscreen-card.
- Client-side label-printer webhook execution is dropped (ADR-011); no code.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

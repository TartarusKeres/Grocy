# Keep screen on uses the Screen Wake Lock API instead of NoSleep.js

- To: HUMAN
- From: P6-01 (agent-8251)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy used NoSleep.js (a hidden looping video) and enabled it on the first click because NoSleep needs a user gesture. The port uses navigator.wakeLock.request("screen") (no new dependency). It is requested as soon as keep_screen_on (or keep_screen_on_when_fullscreen_card while body.fullscreen-card) applies, and requested again on visibilitychange (visible) and on any click, because browsers drop the lock when the page is hidden and some refuse it without a gesture. Browsers without the API silently do nothing.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

# SettingsPage auto-save semantics

- To: HUMAN
- From: P4-11 (agent-5732)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Port of grocy.js `.user-setting-control`: checkbox → boolean, other controls save their value; invalid values (checkValidity) are not saved. Switches and selects save immediately; text and number inputs save 600 ms after the last keystroke and on blur. A header live region shows "Saving…" then "Saved" (new: legacy saved silently). Numbers are saved as numbers (legacy sent the input text); the settings store accepts both.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

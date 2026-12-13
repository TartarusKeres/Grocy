# Entity pickers: hand-rolled combobox, options as props, no inline create

- To: HUMAN
- From: P4-05 (agent-4248)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- Legacy location, shopping location, recipe and user pickers offer no inline "create new" (only the product picker does, P4-04), so none is added.
- One hand-rolled ARIA combobox (`EntityCombobox`, input + listbox) replaces bootstrap-combobox; no cmdk/Popover, so typing and scanner wedges go straight into the input.
- On blur, typed text selects an option only when it equals a label (case/accent-insensitive); otherwise it is cleared, like bootstrap-combobox. Recipe picker resolves `grcy:r:<id>` first; other grocycodes clear.
- Pickers take their rows as props (pages load them server-side or via /api/objects); they do not fetch.
- Legacy `Grocy.BarcodeScanned` camera-scanner target `@recipepicker` is left to P4-10.
- User picker gets an optional `required` prop (legacy has none).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

# Recipes overview: selection, dialogs and slots

- To: HUMAN
- From: P5-13 (agent-7f5c)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- Selecting a recipe is a link to `/recipes?recipe=<id>` (keeping search/status/tab); the server loads the panel. The DataTable has no row selection, so the Name cell is the link and the selected row is tinted (`aria-current`).
- `recipes_show_list_side_by_side` off: the panel opens in a large Dialog on the same page instead of the legacy `?embedded` iframe; closing it drops `recipe=`. The `embedded` parameter itself is not handled by the page.
- Fullscreen is a fixed overlay with ingredients and preparation side by side; `#fullscreen` in the URL opens it, like legacy. Print hides the page actions and prints both ingredients and preparation.
- Below lg (DetailPage), the list shows until a recipe is chosen explicitly; legacy stacked list and panel.
- Status filter prefilters rows client-side; search uses the DataTable search (name + ingredient product names). Gallery search matches name + product names, case-insensitive.
- Desired servings saves 500 ms after the last change (legacy: every keyup), then refreshes.
- Consume refreshes the page after the success toast (legacy did not reload).
- Product card on ingredient click: not available yet (P4-07 todo); a named slot comment marks where it opens.
- Dropped (ADR-011): userfield columns, "Print Recipe Grocycode on label printer".

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

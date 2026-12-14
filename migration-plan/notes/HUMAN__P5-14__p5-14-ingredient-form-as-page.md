# Recipe ingredient form is a page; recipe form saved before sub-changes

- To: HUMAN
- From: P5-14 (agent-3b4d)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
Legacy opens the ingredient form (/recipe/{id}/pos/{posId}?embedded) in an iframe dialog and, after IngredientsChanged, PUTs the recipe form and reloads. Like P5-06 (p5-06-subforms-as-pages) the ingredient form is a normal page that returns to /recipe/{id} on save (Cancel too). To keep legacy's "unsaved recipe edits are not lost" behaviour, Add/Edit ingredient, Add/Edit included recipe and the delete confirms first PUT the recipe form when it is dirty and valid (the picture is not part of that save, like legacy serializeJSON). The included recipe dialog stays a dialog. Other differences: Enter in a recipe form input saves (legacy bug: it clicked a non-existent #save-recipe-button); "Show notes" uses a dialog instead of bootbox.alert; the Picture section is edit-mode only (legacy hides the whole right column in create mode); an ingredient id belonging to another recipe answers 404 instead of editing it under the URL's recipe.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._

# P4-09 · Charts & rich text

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M |
| Model | sonnet |
| Effort | medium |
| Release | base |
| Depends on | [P1-13](P1-13-design-system-application-shell.md) |
| Unblocks | [P4-07](P4-07-product-card.md), [P5-06](P5-06-page-product-form.md), [P5-11](P5-11-pages-stock-journal-journal-summary-spendings-re.md), [P5-13](P5-13-page-recipes-overview.md), [P5-14](P5-14-pages-recipe-form-ingredient-form-recipe-setting.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

Chart and rich text primitives.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/charts/**`
- `web/src/components/grocy/rich-text/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-09
- `public/js/grocy_summernote.js`
- `package.json (chart.js plugins in use)`
- `public/viewjs/stockreportspendings.js`
- `public/viewjs/components/productcard.js (chart)`

## Tasks

- [ ] Chart wrappers (line with trendline, bar, doughnut with labels) on Chart.js 4 + react-chartjs-2, theme aware.
- [ ] Rich text editor (Tiptap) producing HTML compatible with the API sanitizer allow-list; safe HTML renderer.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done: what was built, where, public functions/components, deviations from the plan, known gaps, tips for dependants._

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

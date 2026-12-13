# P4-09 · Charts & rich text

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | M |
| Model | opus |
| Effort | xhigh |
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

- [x] Chart wrappers (line with trendline, bar, doughnut with labels) on Chart.js 4 + react-chartjs-2, theme aware.
- [x] Rich text editor (Tiptap) producing HTML compatible with the API sanitizer allow-list; safe HTML renderer.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

**What exists** (web/src/components/grocy/):
- `charts/` (import from `@/components/grocy/charts`, all `"use client"`): `LineChart`, `BarChart`, `DoughnutChart` on Chart.js 4 + react-chartjs-2, theme aware via `useChartTheme()` (follows the `dark` class on `<html>`, reads `--foreground`/`--muted-foreground`/`--border`/`--card`). Every chart takes a required `label` (canvas aria-label + caption of a screen-reader-only data table), `height` (default 300), `className`, `empty` (rendered instead of the chart when there is no data).
  - `LineChart({ series: [{label, points: [{x: Date|ms|"YYYY-MM-DD[ HH:mm:ss]", y}], color?}], trendline?, formatValue?, formatX?, beginAtZero? })`. `trendline` adds legacy's hidden, always-drawn dotted linear trendline over all points (hidden from legend/tooltips). x is a linear epoch-ms axis formatted `YYYY-MM-DD`.
  - `BarChart({ labels, series: [{label, values, color?}], formatValue?, horizontal?, stacked?, legend? })`: one series → one colour per bar, no legend.
  - `DoughnutChart({ slices: [{label, value, color?}], formatValue?, sliceLabels? (default on: "label 12.5%"), center?: {value, caption}, legend? })`: legacy spendings report (Paired12 colours, total in the centre).
  - Pure builders in `config.ts` (`buildLineChart|BarChart|DoughnutChart`), palettes in `palette.ts` (`PAIRED_12`, `categoricalColors`, `seriesColor`), registration in `register.ts`, centre text plugin `grocyCenterText`.
- `rich-text/` (import from `@/components/grocy/rich-text`):
  - `RichTextEditor({ id, value, onChange(html), onBlur?, disabled?, minHeight? (300), aria-* })`: Tiptap replacement for summernote. Toolbar: undo/redo, paragraph/H1-H4, bold/italic/underline, clear formatting, bullet/numbered list, quote, link, picture (URL + alt, `class="img-fluid"` like legacy), code view. Emits `""` for an empty document. `<label htmlFor={id}>` works in both modes (the editor links itself to the label).
  - Content with markup the visual editor cannot keep (`hasUnsupportedMarkup`: tables, iframes, spans, styles, classes…) opens in the HTML source view with a hint, so it is not stripped on save.
  - `RichTextContent({ html, className?, empty? })`: safe renderer (DOM sanitiser `sanitizeRichText`, same allow-list as the API + URL checks, sandboxed iframes); renders after hydration only.
  - `RICH_TEXT_ALLOWED` mirrors `src/server/api/sanitize.ts`; `sanitize.test.tsx` proves editor output passes `purifyHtml` unchanged (modulo `<br />` vs `<br>`).

**Decisions**: `p4-09-rich-text-editor-scope`, `p4-09-client-dom-sanitizer`, `p4-09-chart-differences`.

**Deviations**: no font size/colour/alignment/table/video buttons (no extra Tiptap packages); edit those as HTML in the code view. Doughnut labels sit at the slice edge (datalabels) instead of outlabels; tooltips enabled.

**Tips**:
- Pass `formatCurrency(v, opts)` / `formatQuantityAmount` from `@/lib/format` as `formatValue` (memoise it, and the series arrays, to avoid re-building the chart every render).
- Product card price history: one series per store ("Unknown store" when none), `trendline`, `empty="No price history available"` (P4-xx/P5 product card).
- Spendings report: `DoughnutChart` with `center={{ value: formatCurrency(total), caption: "Total" }}`.
- jsdom has no canvas: in component tests mock `react-chartjs-2` (see `charts/charts.test.tsx`).

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-7b76 · Chart wrappers (line+trendline, bar, doughnut with labels/centre text) and Tiptap rich text editor + safe renderer; 30 tests

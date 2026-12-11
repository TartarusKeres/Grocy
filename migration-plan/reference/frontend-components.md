# Inventory: legacy frontend → new components

Each legacy frontend asset has one owner. Page-level view JS (`public/viewjs/<view>.js`) belongs to the Phase 5 WP that owns the route; see [ui-routes.md](ui-routes.md).

## Global JS (`public/js/`)

| Legacy file | Responsibility | New home | Owner WP |
|---|---|---|---|
| `grocy.js` → `Grocy.Api.*` | fetch wrappers, file upload | `src/client/api` | P1-11 |
| `grocy.js` → `Grocy.Translator*`, `__t`, `__n` | client translations | `src/i18n` | P1-10 |
| `grocy.js` → `FrontendHelpers.ValidateForm`, `BeginUiBusy`, `EndUiBusy`, `ShowGenericError` | form validation, busy state, error display | `components/grocy/form` | P4-02 |
| `grocy.js` → `SaveUserSetting`, `DeleteUserSetting`, `Grocy.UserSettings` | user settings on the client | `components/providers` (user settings store) | P1-13 |
| `grocy.js` → `RunWebhook` | client-side label printer webhook | `components/runtime` | P6-01 |
| `grocy.js` → `GetTopmostWindow`, iframe/embedded helpers | iframe dialogs | dropped (dialogs, ADR-005) | — |
| `grocy.js` → misc (`FormFocusDelay`, Enter-key handling, `GetUriParam`) | focus and keyboard flow | `components/grocy/form`, page templates | P4-02, P4-11 |
| `extensions.js` | small JS helpers | inline per consumer / lodash-es | — |
| `grocy_clock.js` | header clock | `components/runtime` | P6-01 |
| `grocy_datatables.js` | DataTables defaults, state persistence, row grouping | `components/grocy/data-table` | P4-01 |
| `grocy_dbchangedhandling.js` | auto reload on DB change | `components/runtime` | P6-01 |
| `grocy_menu_layout.js` | sidebar behaviour | `components/layout` | P1-13 |
| `grocy_nightmode.js` | night mode incl. auto time range | `components/providers` (theme) | P1-13 |
| `grocy_summernote.js` | rich text editor setup | `components/grocy/rich-text` | P4-09 |
| `grocy_uisound.js` | UI sounds | `components/runtime` | P6-01 |
| `grocy_wakelockhandling.js` | keep screen on | `components/runtime` | P6-01 |

## Shared components (`public/viewjs/components/` + `views/components/`)

| Legacy component | New component | Owner WP |
|---|---|---|
| `productpicker` | `components/grocy/product-picker` | P4-04 |
| `productamountpicker` | `components/grocy/product-amount-picker` | P4-06 |
| `productcard` | `components/grocy/cards/product-card` | P4-07 |
| `chorecard`, `batterycard`, `calendarcard` | `components/grocy/cards/{chore,battery,calendar}-card` | P4-12 |
| `locationpicker`, `shoppinglocationpicker`, `recipepicker`, `userpicker` | `components/grocy/pickers` | P4-05 |
| `numberpicker` | `components/grocy/number-input` | P4-02 |
| `datetimepicker`, `datetimepicker2` | `components/grocy/date-picker` | P4-03 |
| `camerabarcodescanner` | `components/grocy/barcode-scanner` | P4-10 |
| `userfieldsform`, `userfields_thead`, `userfields_tbody` (Blade only) | `components/grocy/userfields` | P4-08 |
| `userpermission_select` (Blade only) | `features/users` | P5-02 |

## CSS (`public/css/`)

| Legacy | New | Owner WP |
|---|---|---|
| `grocy.css`, `grocy_menu_layout.css`, `grocy_night_mode.css` | Tailwind tokens + `globals.css`; port only the rules that still matter (print styles, status colours) | P1-13 |
| print layouts (shopping list, location content sheet, labels) | `@media print` styles in the owning feature | P5-07, P5-12 |

## Layout (`views/layout/default.blade.php`)

| Concern | New home | Owner WP |
|---|---|---|
| sidebar menu, top bar, user menu | `components/layout`, `(app)/layout.tsx` | P1-13 |
| `Grocy.*` bootstrap object (settings, permissions, flags, translations) | server layout → providers | P1-13 (+ P1-10 translations) |
| `custom_css.html` / `custom_js.html` injection | `components/runtime` | P6-01 |
| night mode classes, clock placeholder | providers / runtime | P1-13 / P6-01 |

## Third-party frontend libraries (`package.json`)

| Legacy library | Replacement | Owner WP |
|---|---|---|
| bootstrap 4, animate.css, @fontsource/roboto | Tailwind + shadcn/ui, tailwind animations, next/font | P1-13 |
| jquery, jquery-serializejson | React, react-hook-form | — |
| bootstrap-select, bootstrap-combobox | shadcn Command + Popover combobox | P4-04, P4-05 |
| bootbox | AlertDialog confirm service | P1-13 |
| toastr | sonner | P1-13 |
| datatables.net (+ colreorder, rowgroup, select) | TanStack Table | P4-01 |
| tempusdominus-bootstrap-4, daterangepicker, moment | react-day-picker (shadcn Calendar), date-fns | P4-03 |
| fullcalendar 3 | @fullcalendar/react 6 | P5-15, P5-20 |
| chart.js 2 + colorschemes/doughnutlabel/piechart-outlabels/trendline | chart.js 4 + react-chartjs-2 + plugins | P4-09 |
| summernote | Tiptap | P4-09 |
| swagger-ui-dist | swagger-ui-react | P5-01 |
| @zxing/library | @zxing/browser (or BarcodeDetector) | P4-10 |
| bwip-js | bwip-js (server-side PNG; client-side if labels need it) | P2-19 |
| nosleep.js | Wake Lock API | P6-01 |
| gettext-translator, sprintf-js | own translator (P1-10) | P1-10 |
| @fortawesome/fontawesome-free | lucide-react for the UI; FontAwesome CSS kept for user entity icons | P1-13 |

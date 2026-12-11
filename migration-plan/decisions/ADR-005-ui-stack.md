# ADR-005: UI stack: Tailwind CSS + shadcn/ui

- Status: Accepted
- Date: 2026-12-11
- Author: human (planning session; the user chose Tailwind + shadcn/ui)
- Affects WPs: P1-13, all of Phase 4 and Phase 5, P6-01

## Context

The legacy UI uses Bootstrap 4, jQuery, DataTables, bootstrap-select/combobox, tempusdominus/daterangepicker, bootbox, toastr, summernote, Chart.js 2, FullCalendar 3, swagger-ui and zxing. The owner is strongest in architecture and weakest in UX design, so the plan supplies UX decisions through templates and guidelines instead of leaving them to each page.

## Decision

| Concern | Choice |
|---|---|
| Styling | Tailwind CSS v4 with design tokens; light and dark themes (dark = Grocy "night mode") |
| Components | shadcn/ui (Radix based), copied into `src/components/ui`. Initial set installed by P1-13: accordion, alert, alert-dialog, avatar, badge, breadcrumb, button, calendar, card, checkbox, collapsible, command, context-menu, dialog, drawer, dropdown-menu, form, hover-card, input, label, pagination, popover, progress, radio-group, scroll-area, select, separator, sheet, sidebar, skeleton, sonner, switch, table, tabs, textarea, toggle, toggle-group, tooltip |
| Tables | TanStack Table v8, wrapped once in P4-01 |
| Server state on the client | TanStack Query v5 |
| Forms | react-hook-form + zod (+ `@hookform/resolvers`) |
| Dates | date-fns (replaces moment); shadcn Calendar (react-day-picker) inside the P4-03 pickers |
| Toasts / dialogs | sonner / AlertDialog-based confirm service (replace toastr / bootbox) |
| Calendar views | FullCalendar v6 React (`@fullcalendar/react`, daygrid, timegrid, interaction; MIT parts only) |
| Charts | Chart.js 4 + react-chartjs-2 (+ trendline / datalabels plugins as needed) |
| Rich text | Tiptap (replaces summernote); its output must pass the API sanitizer |
| Barcode scanning | `@zxing/browser`, or native `BarcodeDetector` where available |
| Icons | lucide-react for the UI. **FontAwesome CSS stays available**, because user entities store FontAwesome class names (`icon_css_class`) |
| API docs page | swagger-ui-react |
| Fonts | Roboto via `next/font` or fontsource (legacy look) |

### Interaction model

- No iframes. Edit forms are standalone pages that can also open as dialogs (P4-11 EditPage template).
- The legacy `?embedded`, `?closeAfterCreation` and `?flow=...` query-parameter flows are replaced by in-app dialog flows (P4-04).
- Every page uses a P4-11 template and follows [architecture/ui-guidelines.md](../architecture/ui-guidelines.md).

## Consequences

- The UI will not look like legacy Grocy. Functional parity, not visual parity, is the target.
- Keyboard-first and USB-scanner-first flows (purchase, consume) must be explicitly re-created and tested. They are a core strength of Grocy.

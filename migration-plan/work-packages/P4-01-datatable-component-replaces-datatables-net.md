# P4-01 · DataTable component (replaces DataTables.net)

| | |
|---|---|
| Phase | [4 – Shared UI components](../phases/phase-4-shared-ui.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P1-13](P1-13-design-system-application-shell.md), [P1-11](P1-11-typed-api-client-openapi-types-fetch-client-tans.md) |
| Unblocks | [P4-11](P4-11-page-templates-ux-patterns.md), [P5-02](P5-02-pages-users-permissions-sessions-user-settings.md), [P5-04](P5-04-pages-locations-shopping-locations-product-group.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

One table component for all ~40 legacy tables.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- No userfield columns.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/grocy/data-table/**`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P4-01
- `public/js/grocy_datatables.js`
- `views/*.blade.php (table markup, e.g. stockoverview, products)`
- `migration-plan/architecture/ui-guidelines.md`

## Tasks

- [x] TanStack Table based: global search, column sorting (incl. hidden sort keys), column visibility & reordering, row grouping (rowGroup) with selectable group column, row actions menu, responsive/mobile card mode, sticky header, empty/loading states, optional virtualization.
- [x] Per-user persisted state in user settings (`datatables_state_<tableId>`, `datatables_rowGroup_<tableId>`; define the new JSON format, ignore legacy-format values gracefully).
- [ ] Userfield columns support (dynamic columns per entity). _(not applicable: ADR-011)_
- [x] Table options dialog (columns, grouping, reset).

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Component tests; gallery entry; performance with 2 000 rows acceptable.

## Handoff notes

**Built** (`web/src/components/grocy/data-table/`, import from `@/components/grocy/data-table`):
- `DataTable<T>` ("use client"): props `tableId` (setting key, use the legacy table id), `label`, `data`, `columns`, `getRowId`, `search` (page search text), `defaultSort`, `defaultGroupBy`, `rowActions(row)`, `rowLabel`, `rowClassName(row)` (status colours), `loading`, `emptyState`, `noMatchState`, `virtualize` (`"auto"` >200 items | bool), `maxHeight` (default `calc(100dvh - 12rem)`, `null` = no scroll area), `mobileCards`.
- `DataTableColumn<T>`: `id`, `header`, `accessor`, `cell`, `sortValue` (hidden sort key), `searchValue`, `groupValue`/`allowGrouping`, `sortable`, `searchable`, `hideable`, `defaultHidden`, `disabled` (feature flag off: not rendered, still searched), `mobilePriority` (1 title, 2 subtitle, 3+ details, 0 not on cards), `align`, `headerClassName`, `cellClassName`.
- `DataTableRowAction`: `label`, `icon`, `onSelect` | `href`, `destructive`, `disabled`, `inline` (icon button beside the menu on desktop; all in the menu on cards).
- `TableOptionsDialog` (Hide/view columns, move up/down, Group by, Reset with confirm, OK), `RowActions`, pure helpers (`parseSearchTerms`, `compareValues`, `parseLayout`/`serializeLayout`, `parseRowGroup`/`serializeRowGroup`, `stateSettingKey`, `rowGroupSettingKey`).
- `DataTableGalleryExample`: gallery entry for P4-11 (note `P4-11__P4-01__data-table-gallery-entry.md`).
- Tests: `search.test.ts`, `state.test.ts`, `data-table.test.tsx` (sorting, persistence, search, states, stored/legacy layout, grouping, options dialog, actions, cards, 2 000 rows virtualized and unvirtualized). Checked in Chromium too: sticky header, 2 000-row scroll, grouping, mobile cards.

**Behaviour**: no paging (legacy). Smart search, accent-neutral, hidden columns searchable. Click sort asc/desc, shift-click multi-sort. Group headers collapsible (memory only), groups ascending. First column = options button (header) + row actions, like legacy.

**Decisions**: `p4-01-table-state-format`, `p4-01-sort-and-search-semantics`, `p4-01-column-reorder-and-layout`.

**Deviations**: no userfield columns (ADR-011). Column reorder via dialog buttons, not header drag. Sorting is case-insensitive (legacy was case-sensitive by accident). Dependency added: `@tanstack/react-virtual` 3.14.34.

**Tips**:
- Needs `UserSettingsProvider`, `ConfirmProvider`, `TooltipProvider` (all in `AppProviders`). Tests: wrap them and pass a fake `transport`; jsdom needs ResizeObserver/pointer-capture stubs (see data-table.test.tsx).
- Page filters (location select, "show disabled"…) filter `data` before passing it; only the text search goes through `search`.
- Keep column `id`s stable: they are stored in user settings.
- Virtualized tests in jsdom: stub `HTMLElement.prototype.clientHeight` so a window renders.
- Until P2-01 the settings PUT/DELETE return 501; the local value is kept.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-c3bc · DataTable component (TanStack Table + virtual): search, sort, visibility/order, grouping, row actions, mobile cards, sticky header, persisted v1 state, options dialog, tests, gallery entry

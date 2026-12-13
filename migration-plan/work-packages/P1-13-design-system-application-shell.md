# P1-13 · Design system & application shell

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | L |
| Model | opus |
| Effort | xhigh |
| Release | base |
| Depends on | [P1-02](P1-02-shared-contracts-registries-full-stub-skeleton.md), [P1-03](P1-03-configuration-feature-flags-clock-logging.md), [P1-10](P1-10-localization-gettext-po-locale-resolution-format.md) |
| Unblocks | [P4-01](P4-01-datatable-component-replaces-datatables-net.md), [P4-02](P4-02-form-kit-number-input.md), [P4-09](P4-09-charts-rich-text.md), [P4-10](P4-10-camera-barcode-scanner.md), [P4-12](P4-12-chore-battery-calendar-cards.md), [P6-01](P6-01-client-runtime-behaviours-web-manifest.md) |
| Status | Tracked only in [STATUS.md](../STATUS.md) |

## Goal

The look, navigation and global chrome of the new app; every later page drops into this shell.

## Scope changes (ADR-011)

These override the tasks and acceptance criteria below. The global ADR-011 rules in PROTOCOL section 7a also apply.

- Navigation hides dropped features (batteries, tasks, equipment, calendar, userfields/user entities, API keys, API docs). No locale switcher.

## Owns (exclusive write scope)

While this WP is `in-progress`, only its owner may modify these paths (PROTOCOL section 5). Unit tests live next to the source files and are included.

- `web/src/components/ui/**`
- `web/src/components/layout/**`
- `web/src/components/providers/**`
- `web/src/components/placeholder/**`
- `web/src/app/(app)/layout.tsx`
- `web/src/app/layout.tsx` (handover from P1-01 once it is done: `lang`, `dir` and the theme class live on the root `<html>`)
- `web/src/app/page.tsx`
- `web/src/app/globals.css`
- `web/src/app/not-found.tsx`
- `web/src/app/error.tsx`
- `web/src/app/global-error.tsx`
- `web/src/app/(app)/forbidden.tsx`
- `web/public/**`
- `web/next.config.ts` (adopted from P1-01: enable experimental.authInterrupts so forbidden() and (app)/forbidden.tsx work (P1-13 403 page))
- `web/tests/e2e/shell.spec.ts` (adopted from nobody: Playwright smoke test of the app shell (P1-13 DoD))

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), handoff notes of every dependency WP, `notes/` addressed to P1-13
- `views/layout/default.blade.php`
- `views/errors/*.blade.php`
- `public/css/*.css`
- `public/js/grocy_menu_layout.js`
- `public/js/grocy_nightmode.js`
- `public/img/**`
- `migration-plan/decisions/ADR-005-ui-stack.md`
- `migration-plan/architecture/ui-guidelines.md`
- `oracle/ui-capture/ (if available)`

## Tasks

- [x] Tailwind theme tokens (light/dark), typography, spacing scale; install the shadcn/ui component set listed in ADR-005 into `components/ui` (later additions follow PROTOCOL section 6).
- [ ] App shell `(app)/layout.tsx`: responsive sidebar navigation mirroring the legacy menu (sections, order, icons), filtered by feature flags and permissions, user entities flagged `show_in_sidebar_menu`, top bar with user menu (settings pages, user settings, manage API keys, about, logout), optional header clock placeholder (behaviour in P6-01), mobile drawer. _(not applicable: ADR-011)_
- [x] Night mode: `on`/`off`/`follow-system` + automatic time range (`auto_night_mode_*` settings), persisted to user settings, no flash on load.
- [x] Error pages (404, 403 via `forbidden()`, 500) with legacy content; `NotMigrated` placeholder component used by stubs.
- [x] Root `/`: redirect to `ENTRY_PAGE` mapping (stock -> `/stockoverview`, etc.).
- [x] Copy static assets from `public/img`, `public/uisounds`, `robots.txt` into `web/public/`.
- [x] Global providers: QueryClient (from P1-11), i18n provider, theme, toaster (sonner), confirm-dialog service (replacement for bootbox).
- [x] Client user-settings store (replacement for `Grocy.UserSettings` + `SaveUserSetting`/`DeleteUserSetting`): hydrated from the server, optimistic updates via `PUT/DELETE /api/user/settings/{key}`, used by night mode, DataTable state, settings pages.
- [x] RTL support (`dir` attribute) for `he_IL`.
- [ ] Root `src/app/layout.tsx` (from P1-01): set `lang` from the resolved locale (P1-10), `dir`, and the night-mode class without a flash. `globals.css` was seeded by P1-01 through `shadcn init` (radix-nova preset, Roboto via Fontsource as `--font-sans`); restyle it freely. _(not applicable: ADR-011)_

### Routes (see [ui-routes.md](../reference/ui-routes.md))

- [x] `GET /` -> `page.tsx`

## Out of scope

- Page templates (P4-11)
- Client runtime behaviours (P6-01)

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)
- [x] Shell renders for every stub page; navigation hides disabled features; keyboard accessible; Lighthouse a11y >= 95 on the shell.

## Notes & pitfalls

- Follow architecture/ui-guidelines.md; record any deviation in your handoff notes.
- Read the current user, permissions and settings only through the P1-02 contracts; until P1-09 is done, the contracts' stub implementation (default user, all permissions) is used, so this WP does not wait for P1-09.

## Handoff notes

**What exists** (web/):
- `src/components/ui/**`: ADR-005 shadcn set (radix-nova) + `field`, `input-group`. No `form` in this registry style: use react-hook-form with `field`. `use-mobile.ts` lives here (`useIsMobile` <768, `useIsBelow(n)`, `SIDEBAR_DRAWER_BREAKPOINT` 1024). Local edits: sidebar desktop/drawer switch at `lg`, `SidebarInset` is a `<div>` (landmarks), `Toaster` takes `theme` as a prop (no next-themes).
- `src/app/globals.css`: Grocy blue primary/ring, status tokens `success|warning|info` (+`-foreground`) and `destructive-foreground`, light and `.dark`.
- `src/components/layout/`: `navigation.ts` (pure: `buildNavigation({flags, permissions})` → sections/masterData/settings, `isActiveLink`, `entryPagePath`, `buildUserMenu`), `shell-data.ts` (server: cached `loadShellData()` → `ShellData`), `app-shell.tsx` (sidebar + top bar + `<main id="page-content">`), `app-sidebar.tsx`, `top-bar.tsx` (View settings popover, Settings menu, user menu, `HeaderClockSlot`), `night-mode.ts` (`computeNightMode`, `nightModeInitScript`, `boolVal`, `parseHhMm`), `error-panel.tsx`, `server-error.tsx`, `redirect-countdown.tsx`.
- `src/components/providers/`: `AppProviders` (QueryProvider, ShellProvider, UserSettingsProvider, NightModeProvider, TooltipProvider, ConfirmProvider, Toaster). Hooks: `useShell()`, `useFeatureFlag(flag)`, `useHasPermission(p)`, `useUserSettings()`, `useUserSetting(key)` → `[value, set(value, {force})]`, `useNightMode()`, `useConfirm()` → `confirm({title, description?, confirmLabel?, cancelLabel?, destructive?})` → Promise<boolean>.
- Pages: `(app)/layout.tsx` (shell), root `layout.tsx` (`lang`, `dir`, `dark` class + no-flash script), `page.tsx` (ENTRY_PAGE redirect), `not-found.tsx` (in shell, back to / after 5 s), `(app)/forbidden.tsx` (`forbidden()` → 403; `experimental.authInterrupts` enabled in next.config.ts), `error.tsx`/`global-error.tsx` (Next 16.5 `retry` API).
- `public/`: img, uisounds, robots.txt. `tests/e2e/shell.spec.ts`: redirect, nav, dropped features hidden, keyboard menus, night mode, 404, mobile drawer, axe (light+dark) clean.

**Decisions**: `p1-13-shell-data-fallback`, `p1-13-night-mode-legacy-parity`, `p1-13-root-redirect-only`.

**Deviations**: Lighthouse not run; axe-core (Lighthouse's a11y engine) reports zero violations in both themes. View settings is a Popover (inputs inside a menu break typeahead). User menu shows the username like legacy. Auto reload / clock / keep-screen-on toggles only persist their settings (behaviour P6-01). RTL: `dir` derives from the locale, always `ltr` while English-only. No i18n provider (P1-10 `useT()` needs none). Error pages outside (app) (500) render without the shell.

**Tips**:
- Pages render inside `<main id="page-content">` with 16/24 px padding; P4-11 templates add titles/actions.
- Hide UI with `useFeatureFlag` / `useHasPermission` (client) or `loadShellData()` (server).
- Settings pages (P5): `useUserSetting(key)` gives optimistic writes via `PUT/DELETE /api/user/settings/{key}` (P2-01; 501 until then, local value kept).
- P6-01: header clock renders into `[data-slot=header-clock]` when `show_clock_in_header` is on.
- P1-09: see note `P1-09__P1-13__page-request-context.md`.

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._

- 2026-12-13 · agent-ec4b · P1-13: shadcn set + Grocy tokens, app shell (sidebar/drawer, top bar menus), night mode (no flash), user-settings store, confirm service, providers, error pages, ENTRY_PAGE redirect, static assets; unit/component/e2e+axe tests
- 2026-12-13 · agent-ec4b · P1-13: shadcn set + Grocy tokens, app shell (sidebar/drawer, top bar menus), night mode (no flash), user-settings store, confirm service, providers, error pages, ENTRY_PAGE redirect, static assets; unit/component/e2e+axe tests

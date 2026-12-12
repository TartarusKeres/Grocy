# /about

- Legacy: `SystemController::About`
- Blade view: `views/about.blade.php`
- View JS: `public/viewjs/about.js`
- Owner: P5-01.
- Source: code (view, view JS, controller). Both tabs and `?tab=changelog` checked on the runner.

## Layout
- Title "About Grocy"; tabs "System info" (default) and "Changelog".
- System info: a two-column table, English labels hard-coded: Version, Released on (date plus relative time), PHP Version, SQLite Version, Database Version, OS, Client (browser user agent). Runner: 4.7.1, 2026-09-04, PHP 8.5.13, SQLite 3.46.1, DB version 261. Then "Do you find Grocy useful?" and a "Say thanks" button (external link, new tab).
- Changelog: one card per release (runner: 84), header "Version X / Released on <date> <relative time>" toggles the body (`collapse-next`); the newest 5 releases (release number >= newest - 4) start open; bodies are Markdown rendered with Parsedown.

## Query parameters
- `tab=changelog`: shows the Changelog tab.

## Notes
- The new app has no SQLite and no PHP: the rows for those are replaced by the new stack's equivalents (Next.js, MongoDB, schema version) in P5-01; the changelog source is a P5-01 decision.

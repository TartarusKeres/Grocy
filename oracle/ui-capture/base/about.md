# /about

- Legacy: `SystemController::About`
- Blade view: `views/about.blade.php`
- View JS: `public/viewjs/about.js`
- Source: static read of the view and JS (P0-04a). Verify against the runner screenshot where one exists.

## Visible sections
- Application name, version, and copyright / licence information.
- Changelog section (rendered from the bundled changelog).

## Query parameters
- `tab=changelog`: opens the changelog tab directly (`about.js`).

## Actions
- Links to the project website and source. No forms.

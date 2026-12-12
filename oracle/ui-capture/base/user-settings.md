# /usersettings

- Legacy: `UsersController::UserSettings`
- Blade view: `views/usersettings.blade.php`
- View JS: `public/viewjs/usersettings.js`
- Owner: P5-02. ADR-011: English only. The page and its Language select are dropped or reduced to the Default option; the other user settings live on their own pages (`/stocksettings`, `/shoppinglistsettings`, `/recipessettings`, `/choressettings`).
- Source: code (view, view JS, controller). Page checked on the runner.

## Layout
- Title "User settings"; one select "Language" (Default plus all legacy locales, runner lists Bulgarian, Catalan, Czech, Danish, German, Greek, English, …); button OK (→ `/`, `link-return`).
- That is all. (The earlier note's "other per-user preferences" are not on this page; the header menu has toggles for auto reload, clock, night mode, keep screen on, which are stored as user settings by the shared JS.)

## Behaviour
- Changing the select saves the setting `locale` at once (`user-setting-control`, `PUT user/settings/locale`) (a language change is not applied by this page itself; not re-checked). The select shows the stored value (`#locale` set from `Grocy.UserSettings.locale`).
- Legacy quirk: the view marks the active option with `checked`, which has no effect on an option; the JS sets the value instead.

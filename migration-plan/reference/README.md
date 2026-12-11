# Reference: legacy inventories

These files are the exhaustive checklists of what must be migrated. Each item has exactly one owning WP. Most files are generated from the legacy sources (routes.php, the replayed migrations, config-dist.php, services/). Correct them through PROTOCOL section 8.4.

| File | Content | Count |
|---|---|---|
| [legacy-architecture.md](legacy-architecture.md) | How the PHP app works: request lifecycle, where the logic lives | — |
| [legacy-schema.sql](legacy-schema.sql) | **Final** SQLite DDL after all 254 SQL migrations (tables, views, triggers, indexes) | — |
| [db-tables.md](db-tables.md) | Tables → collections → model WP | 36 |
| [db-views.md](db-views.md) | Views → read models → owner WP | 45 |
| [db-triggers.md](db-triggers.md) | Triggers → hooks → owner WP, with fire order | 58 |
| [api-endpoints.md](api-endpoints.md) | API operations → route files → owner WP, with permissions | 89 |
| [ui-routes.md](ui-routes.md) | UI routes → Blade view + JS → page files → owner WP | 84 |
| [services.md](services.md) | PHP service methods, helpers and middleware → owner WP | — |
| [frontend-components.md](frontend-components.md) | Legacy JS/CSS/Blade components and libraries → new components → owner WP | — |
| [dependencies.md](dependencies.md) | Composer/Yarn libraries → Node/React replacements (P1-01 installs them) | — |
| [config-settings.md](config-settings.md) | All `Setting()` keys, defaults and consumers | 55 |
| [user-settings.md](user-settings.md) | All user setting keys, defaults and consumers | — |
| [permissions.md](permissions.md) | Permission constants and hierarchy | 30 |
| [localization.md](localization.md) | gettext domains, locales and usage rules | 33 locales |

## Regenerating legacy-schema.sql

1. Replay `migrations/*.sql` in order into an empty SQLite database. Register the functions `regexp`, `grocy_user_setting` and `ceil` as no-op stubs.
2. Dump `sqlite_master`.

The PHP migrations (`0027`, `0031`, `0063`, `0144`, `0162`, `0240`, `0242`, `8888`) change only data, not the schema.

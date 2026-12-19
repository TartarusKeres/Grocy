# Status board

> **Single source of truth for work-package status, sizing and dependencies.** Edit only the row(s) of the WP you are claiming/working on, and only through `mp` (`node migration-plan/tools/mp help`). Dependency edits are plan changes (PROTOCOL section 8); run `mp graph` afterwards, which regenerates every derived table and graph.
> Statuses: `todo` · `in-progress` · `review` · `blocked` · `done` · `split` (replaced by sub-WPs) · `abandoned` (dropped or merged, see [ADR-011](decisions/ADR-011-scope-reduction.md)). A `todo` WP is ready when every dependency is `done` (`mp ready`).
> **Model / Effort** = the only model family and effort level allowed to claim the WP (PROTOCOL section 4a). **Release** = delivery order, see [RELEASES.md](RELEASES.md): `base` first, then `B1`…`B5`, then `C`.
> Owner = agent id (or `human`). Updated = UTC date of the last change to the row.

## Phase 0 – Legacy oracle

| WP | Title | Size | Model | Effort | Release | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| [P0-01](work-packages/P0-01-legacy-runner-php-app-deterministic-clock.md) | Legacy runner (PHP app, deterministic clock) | M | — | — | base | — | done | agent-3c9e | wp/P0-01-legacy-runner | 2026-12-11 |
| [P0-02](work-packages/P0-02-fixture-datasets-snapshots.md) | Fixture datasets & snapshots | L | — | — | base | P0-01 | done | agent-75ab | wp/P0-02-fixtures | 2026-12-11 |
| [P0-03](work-packages/P0-03-contract-test-harness-record-verify.md) | Contract test harness (record & verify) | M | — | — | base | P0-01 | done | agent-140c | wp/P0-03-contract-harness | 2026-12-11 |
| [P0-04](work-packages/P0-04-legacy-ui-capture-screenshots-behaviour-notes.md) | Legacy UI capture (screenshots & behaviour notes) | M | — | — | — | P0-01, P0-02 | split | — | — | 2026-12-12 |
| [P0-04a](work-packages/P0-04a-legacy-ui-capture-base-pages.md) | Legacy UI capture: base-version pages (text notes, few screenshots) | M | haiku | medium | base | P0-01, P0-02 | done | agent-c2e0 | wp/P0-04a-legacy-ui-capture-base | 2026-12-12 |
| [P0-04b](work-packages/P0-04b-legacy-ui-capture-upgrade-pages.md) | Legacy UI capture: upgrade pages | S | haiku | medium | B1 | P0-04a | done | agent-f9f6 | wp/P0-04b-legacy-ui-capture-upgrade | 2026-12-12 |

## Phase 1 – Foundation

| WP | Title | Size | Model | Effort | Release | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| [P1-01](work-packages/P1-01-scaffold-web-next-js-typescript-tooling-ci.md) | Scaffold web/ (Next.js, TypeScript, tooling, CI) | M | — | — | base | — | done | agent-4094 | wp/P1-01-scaffold-web | 2026-12-11 |
| [P1-02](work-packages/P1-02-shared-contracts-registries-full-stub-skeleton.md) | Shared contracts, registries & full stub skeleton | L | — | — | base | P1-01 | done | agent-c464 | wp/P1-02-contracts-stubs | 2026-12-11 |
| [GATE-1](work-packages/GATE-1-human-review-contracts-stubs-and-adrs.md) | Human review: contracts, stubs and ADRs | S | human | — | base | P1-02 | done | human | — | — |
| [P1-03](work-packages/P1-03-configuration-feature-flags-clock-logging.md) | Configuration, feature flags, clock & logging | M | sonnet | medium | base | P1-02 | done | agent-01b7 | wp/P1-03-configuration-feature-flags-clock | 2026-12-12 |
| [P1-04](work-packages/P1-04-mongodb-data-layer-core-connection-ids-transacti.md) | MongoDB data layer core (connection, ids, transactions, repository, hook runner) | L | opus | xhigh | base | P1-02, P1-03 | done | agent-c6e4 | wp/P1-04-mongodb-data-layer-core | 2026-12-13 |
| [P1-05](work-packages/P1-05-mongoose-models-a-master-data-stock-shopping-lis.md) | Mongoose models A: master data, stock, shopping list, caches | M | opus | xhigh | base | P1-04 | done | agent-b72d | wp/P1-05-mongoose-models-a-master | 2026-12-13 |
| [P1-06](work-packages/P1-06-mongoose-models-b-users-auth-recipes-meal-plan-c.md) | Mongoose models B: users/auth, recipes, meal plan, chores | M | opus | xhigh | base | P1-04 | done | agent-ee6e | wp/P1-06-mongoose-models-b-users | 2026-12-13 |
| [P1-07](work-packages/P1-07-generic-query-engine-legacy-query-order-limit-of.md) | Generic query engine (filter/order/limit/offset for /objects) | S | sonnet | medium | base | P1-02 | done | agent-0654 | wp/P1-07-generic-query-engine | 2026-12-12 |
| [P1-08](work-packages/P1-08-api-framework-route-wrapper-errors-cors-body-par.md) | API framework (route wrapper, errors, body parsing, sanitisation, entity exposure) | M | sonnet | medium | base | P1-02, P1-03, P1-07 | done | agent-c31f | wp/P1-08-api-framework | 2026-12-12 |
| [P1-09](work-packages/P1-09-authentication-sessions-api-keys-permissions-req.md) | Authentication, sessions, permissions & request context | M | opus | xhigh | base | P1-03, P1-04, P1-06 | done | agent-4db4 | wp/P1-09-authentication-sessions-permissions-request | 2026-12-13 |
| [P1-10](work-packages/P1-10-localization-gettext-po-locale-resolution-format.md) | English strings & formatting | S | opus | xhigh | base | P1-02, P1-03 | done | agent-b72d | wp/P1-10-english-strings-formatting | 2026-12-13 |
| [P1-11](work-packages/P1-11-typed-api-client-openapi-types-fetch-client-tans.md) | Typed API client (OpenAPI types, fetch client, TanStack Query setup) | S | sonnet | low | base | P1-02 | done | agent-ccfb | wp/P1-11-typed-api-client | 2026-12-12 |
| [P1-12](work-packages/P1-12-test-infrastructure-fixture-seeding-parity-helpe.md) | Test infrastructure, fixture seeding & parity helpers | M | opus | xhigh | base | P1-04, P1-05, P1-06, P0-02, P0-03 | done | agent-5365 | wp/P1-12-test-infrastructure-fixture-seeding | 2026-12-13 |
| [P1-13](work-packages/P1-13-design-system-application-shell.md) | Design system & application shell | L | opus | xhigh | base | P1-02, P1-03, P1-10 | done | agent-ec4b | wp/P1-13-design-system-application-shell | 2026-12-13 |

## Phase 2 – Domain core (server)

| WP | Title | Size | Model | Effort | Release | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| [P2-01](work-packages/P2-01-users-user-settings-permission-administration.md) | Users, user settings & permission administration (+ API, merged P3-03) | L | opus | xhigh | base | GATE-1, P1-09, P1-10, P1-12, P1-08 | done | agent-7b01 | wp/P2-01-users-user-settings-permission | 2026-12-13 |
| [P2-02](work-packages/P2-02-userfields-user-entities-user-objects.md) | Userfields, user entities & user objects | M | — | — | dropped | GATE-1, P1-09, P1-10, P1-12 | abandoned | — | — | 2026-12-12 |
| [P2-03](work-packages/P2-03-quantity-units-conversion-engine.md) | Quantity units & conversion engine | L | opus | xhigh | base | GATE-1, P1-09, P1-10, P1-12 | done | agent-3fc6 | wp/P2-03-quantity-units-conversion-engine | 2026-12-13 |
| [P2-04](work-packages/P2-04-products-barcodes-integrity-rules-merge-copy.md) | Products & barcodes (integrity rules, merge, copy) | L | opus | xhigh | base | GATE-1, P1-09, P1-10, P1-12, P2-03 | done | agent-5717 | wp/P2-04-products-barcodes | 2026-12-13 |
| [P2-05](work-packages/P2-05-stock-current-stock-read-models-queries.md) | Stock: current stock read models & queries | L | opus | xhigh | base | GATE-1, P1-09, P1-10, P1-12, P2-03, P2-04 | done | agent-587f | wp/P2-05-stock-current-stock-read | 2026-12-13 |
| [P2-06](work-packages/P2-06-stock-history-prices-journals-caches.md) | Stock: history, prices, journals & caches | L | opus | xhigh | base | GATE-1, P1-09, P1-10, P1-12, P2-05 | done | agent-5055 | wp/P2-06-stock-history-prices-journals | 2026-12-13 |
| [P2-07](work-packages/P2-07-stock-bookings-i-purchase-add-inventory-edit-ent.md) | Stock bookings I: purchase/add, inventory, edit entry, compact | L | opus | xhigh | base | GATE-1, P1-09, P1-10, P1-12, P2-05, P2-06 | done | agent-0803 | wp/P2-07-stock-bookings-i-purchase | 2026-12-13 |
| [P2-08](work-packages/P2-08-stock-bookings-ii-consume-open-transfer-undo.md) | Stock bookings II: consume, open, transfer, undo | L | opus | xhigh | base | GATE-1, P1-09, P1-10, P1-12, P2-07, P2-09 | done | agent-514d | wp/P2-08-stock-bookings-ii-consume | 2026-12-13 |
| [P2-09](work-packages/P2-09-shopping-lists.md) | Shopping lists (+ API, merged P3-07) | L | opus | xhigh | base | GATE-1, P1-09, P1-10, P1-12, P1-08, P2-03, P2-05 | done | agent-3722 | wp/P2-09-shopping-lists | 2026-12-13 |
| [P2-10](work-packages/P2-10-recipes-resolution-read-models-integrity.md) | Recipes: resolution read models & integrity | L | opus | xhigh | B2 | GATE-1, P1-09, P1-10, P1-12, P2-03, P2-05, P2-06, P2-09 | done | agent-4708 | wp/P2-10-recipes-resolution-read-models | 2026-12-13 |
| [P2-11](work-packages/P2-11-recipes-operations.md) | Recipes: operations | M | opus | xhigh | B2 | GATE-1, P1-09, P1-10, P1-12, P2-08, P2-09, P2-10 | done | agent-b126 | wp/P2-11-recipes-operations | 2026-12-13 |
| [P2-12](work-packages/P2-12-meal-plan.md) | Meal plan | M | opus | xhigh | B2 | GATE-1, P1-09, P1-10, P1-12, P2-10 | done | agent-eaee | wp/P2-12-meal-plan | 2026-12-13 |
| [P2-13](work-packages/P2-13-chores.md) | Chores | L | opus | xhigh | B3 | GATE-1, P1-09, P1-10, P1-12, P2-01, P2-08 | done | agent-ac71 | wp/P2-13-chores | 2026-12-13 |
| [P2-14](work-packages/P2-14-batteries.md) | Batteries | S | — | — | dropped | GATE-1, P1-09, P1-10, P1-12 | abandoned | — | — | 2026-12-12 |
| [P2-15](work-packages/P2-15-tasks-equipment.md) | Tasks & equipment | S | — | — | dropped | GATE-1, P1-09, P1-10, P1-12 | abandoned | — | — | 2026-12-12 |
| [P2-16](work-packages/P2-16-calendar-events-ical.md) | Calendar events & iCal | M | — | — | dropped | GATE-1, P1-09, P1-10, P1-12 | abandoned | — | — | 2026-12-12 |
| [P2-17](work-packages/P2-17-external-barcode-lookup-plugins.md) | External barcode lookup plugins | M | opus | xhigh | B4 | GATE-1, P1-09, P1-10, P1-12, P2-04 | done | agent-b520 | wp/P2-17-external-barcode-lookup-plugins | 2026-12-13 |
| [P2-18](work-packages/P2-18-files-image-processing.md) | Files & image processing (+ API, merged P3-11) | L | opus | xhigh | B1 | GATE-1, P1-09, P1-10, P1-12, P1-08, P4-07, P5-06 | done | agent-0cd5 | wp/P2-18-files-image-processing | 2026-12-14 |
| [P2-19](work-packages/P2-19-grocycode-barcode-images.md) | Grocycode & barcode images | M | — | — | — | GATE-1, P1-09, P1-10, P1-12 | split | — | — | 2026-12-12 |
| [P2-19a](work-packages/P2-19a-grocycode-parse-format.md) | Grocycode parse & format | S | opus | xhigh | base | GATE-1, P1-09, P1-10, P1-12 | done | agent-267a | wp/P2-19a-grocycode-parse-format | 2026-12-13 |
| [P2-19b](work-packages/P2-19b-grocycode-barcode-images-label-page.md) | Grocycode & barcode images, stock entry label page | M | opus | xhigh | B4 | P2-19a, P4-11, P2-05 | done | agent-55d4 | wp/P2-19b-grocycode-barcode-images-stock | 2026-12-13 |
| [P2-20](work-packages/P2-20-printing-label-printer-webhook-thermal-esc-pos-p.md) | Printing: label printer webhook & thermal (ESC/POS) printer | M | — | — | dropped | GATE-1, P1-09, P1-10, P1-12 | abandoned | — | — | 2026-12-12 |
| [P2-21](work-packages/P2-21-system-info-changelog-fresh-install-bootstrap.md) | System info, changelog & fresh-install bootstrap (+ system API, merged P3-01) | L | opus | xhigh | base | GATE-1, P1-09, P1-10, P1-12, P1-08 | done | agent-267a | wp/P2-21-system-info-changelog-fresh | 2026-12-13 |

## Phase 3 – REST API

| WP | Title | Size | Model | Effort | Release | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| [P3-01](work-packages/P3-01-api-system-openapi.md) | API: system & OpenAPI (merged into P2-21) | S | — | — | dropped | P1-08 | abandoned | — | — | 2026-12-12 |
| [P3-02](work-packages/P3-02-api-generic-entity-endpoints-objects-userfields.md) | API: generic entity endpoints (/objects) | M | opus | xhigh | base | P1-08, P1-12, P1-07 | done | agent-5b04 | wp/P3-02-api-generic-entity-endpoints | 2026-12-13 |
| [P3-03](work-packages/P3-03-api-users-user-settings.md) | API: users & user settings (merged into P2-01) | M | — | — | dropped | P1-08 | abandoned | — | — | 2026-12-12 |
| [P3-04](work-packages/P3-04-api-stock-reads-stock-entry.md) | API: stock reads & stock entry | M | opus | xhigh | base | P1-08, P1-12, P2-05, P2-06, P2-07, P2-19a | done | agent-cb8f | wp/P3-04-api-stock-reads-stock | 2026-12-13 |
| [P3-05](work-packages/P3-05-api-stock-bookings-undo-merge-copy.md) | API: stock bookings, undo, merge, copy | M | opus | xhigh | base | P1-08, P1-12, P2-04, P2-07, P2-08, P2-19a | done | agent-8305 | wp/P3-05-api-stock-bookings-undo | 2026-12-13 |
| [P3-06](work-packages/P3-06-api-printing-external-barcode-lookup.md) | API: external barcode lookup | S | opus | xhigh | B4 | P1-08, P1-12, P2-17 | done | agent-911c | wp/P3-06-api-external-barcode-lookup | 2026-12-13 |
| [P3-07](work-packages/P3-07-api-shopping-list.md) | API: shopping list (merged into P2-09) | S | — | — | dropped | P1-08 | abandoned | — | — | 2026-12-12 |
| [P3-08](work-packages/P3-08-api-recipes.md) | API: recipes | S | opus | xhigh | B2 | P1-08, P1-12, P2-11 | done | agent-dca5 | wp/P3-08-api-recipes | 2026-12-13 |
| [P3-09](work-packages/P3-09-api-chores.md) | API: chores | S | opus | xhigh | B3 | P1-08, P1-12, P2-13 | done | agent-f6cd | wp/P3-09-api-chores | 2026-12-13 |
| [P3-10](work-packages/P3-10-api-batteries-tasks.md) | API: batteries & tasks | S | — | — | dropped | P1-08 | abandoned | — | — | 2026-12-12 |
| [P3-11](work-packages/P3-11-api-files.md) | API: files (merged into P2-18) | S | — | — | dropped | P1-08 | abandoned | — | — | 2026-12-12 |
| [P3-12](work-packages/P3-12-api-entity-matrix-permission-matrix-contract-cov.md) | API: entity matrix & permission matrix contract coverage | M | — | — | dropped | P1-08 | abandoned | — | — | 2026-12-12 |
| [P3-13](work-packages/P3-13-api-calendar-ical.md) | API: calendar (iCal) | S | — | — | dropped | P1-08 | abandoned | — | — | 2026-12-12 |

## Phase 4 – Shared UI components

| WP | Title | Size | Model | Effort | Release | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| [P4-01](work-packages/P4-01-datatable-component-replaces-datatables-net.md) | DataTable component (replaces DataTables.net) | L | opus | xhigh | base | P1-13, P1-11 | done | agent-c3bc | wp/P4-01-datatable-component | 2026-12-13 |
| [P4-02](work-packages/P4-02-form-kit-number-input.md) | Form kit & number input | M | opus | xhigh | base | P1-13 | done | agent-de35 | wp/P4-02-form-kit-number-input | 2026-12-13 |
| [P4-03](work-packages/P4-03-date-time-pickers-with-grocy-shortcuts.md) | Date/time pickers with Grocy shortcuts | M | opus | xhigh | base | P4-02 | done | agent-6dc4 | wp/P4-03-date-time-pickers-with | 2026-12-13 |
| [P4-04](work-packages/P4-04-product-picker-barcode-workflows.md) | Product picker & barcode workflows | L | opus | xhigh | base | P4-02, P2-19a, P3-02, P3-04 | done | agent-04a9 | wp/P4-04-product-picker-barcode-workflows | 2026-12-13 |
| [P4-05](work-packages/P4-05-entity-pickers-location-shopping-location-recipe.md) | Entity pickers (location, shopping location, recipe, user) | S | opus | xhigh | base | P4-02, P3-02 | done | agent-4248 | wp/P4-05-entity-pickers | 2026-12-13 |
| [P4-06](work-packages/P4-06-product-amount-picker-qu-aware.md) | Product amount picker (QU aware) | M | opus | xhigh | base | P4-02, P3-02 | done | agent-a8cf | wp/P4-06-product-amount-picker | 2026-12-13 |
| [P4-07](work-packages/P4-07-product-card.md) | Product card | M | opus | xhigh | base | P4-09, P3-04 | done | agent-89a4 | wp/P4-07-product-card | 2026-12-13 |
| [P4-08](work-packages/P4-08-userfields-form-display-components.md) | Userfields form & display components | M | — | — | dropped | P4-02 | abandoned | — | — | 2026-12-12 |
| [P4-09](work-packages/P4-09-charts-rich-text.md) | Charts & rich text | M | opus | xhigh | base | P1-13 | done | agent-7b76 | wp/P4-09-charts-rich-text | 2026-12-13 |
| [P4-10](work-packages/P4-10-camera-barcode-scanner.md) | Camera barcode scanner & barcode extras in the product picker | M | opus | xhigh | B4 | P1-13, P4-04, P4-11, P3-06 | done | agent-b097 | wp/P4-10-camera-barcode-scanner-barcode | 2026-12-13 |
| [P4-11](work-packages/P4-11-page-templates-ux-patterns.md) | Page templates & UX patterns | M | opus | xhigh | base | P4-01, P4-02 | done | agent-5732 | wp/P4-11-page-templates-ux-patterns | 2026-12-13 |
| [P4-12](work-packages/P4-12-chore-battery-calendar-cards.md) | Chore card | S | opus | xhigh | B3 | P1-13, P3-09 | done | agent-59db | wp/P4-12-chore-card | 2026-12-13 |

## Phase 5 – UI pages

| WP | Title | Size | Model | Effort | Release | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| [P5-01](work-packages/P5-01-pages-login-about-api-docs-api-keys-barcode-scan.md) | Pages: login, about | S | opus | xhigh | base | P4-11, P1-09, P2-21, FIX-001 | done | agent-4ef8 | wp/P5-01-pages-login-about | 2026-12-14 |
| [P5-02](work-packages/P5-02-pages-users-permissions-sessions-user-settings.md) | Pages: users, permissions, sessions, user settings | M | opus | xhigh | base | P4-11, P2-01, P4-01, FIX-001 | done | agent-2201 | wp/P5-02-pages-users-permissions-sessions | 2026-12-13 |
| [P5-03](work-packages/P5-03-pages-userfields-user-entities-user-objects.md) | Pages: userfields, user entities, user objects | M | — | — | dropped | P4-11 | abandoned | — | — | 2026-12-12 |
| [P5-04](work-packages/P5-04-pages-locations-shopping-locations-product-group.md) | Pages: locations, shopping locations, product groups, quantity units, conversions | M | opus | xhigh | base | P4-11, P3-02, P4-01, FIX-001 | done | agent-8708 | wp/P5-04-pages-locations-shopping-locations | 2026-12-13 |
| [P5-05](work-packages/P5-05-pages-products-list-product-barcode-form.md) | Pages: products list & product barcode form | M | opus | xhigh | base | P4-11, P3-02, P3-05, P4-06, FIX-001 | done | agent-9a35 | wp/P5-05-pages-products-list-product | 2026-12-13 |
| [P5-06](work-packages/P5-06-page-product-form.md) | Page: product form | L | opus | xhigh | base | P4-11, P3-02, P4-05, P4-06, P4-09, FIX-001 | done | agent-baeb | wp/P5-06-page-product-form | 2026-12-13 |
| [P5-07](work-packages/P5-07-pages-stock-overview-stock-entries-entry-form-la.md) | Pages: stock overview, stock entries, entry form, location content sheet, stock settings | L | opus | xhigh | base | P4-11, P3-04, P3-05, P2-09, P4-04, P4-07, FIX-001 | done | agent-3d48 | wp/P5-07-pages-stock-overview-stock | 2026-12-13 |
| [P5-08](work-packages/P5-08-page-purchase.md) | Page: purchase | L | opus | xhigh | base | P4-11, P4-03, P4-04, P4-06, P4-07, P3-05, P2-09, FIX-001 | done | agent-8223 | wp/P5-08-page-purchase | 2026-12-14 |
| [P5-09](work-packages/P5-09-page-consume.md) | Page: consume | L | opus | xhigh | base | P4-11, P4-04, P4-06, P4-07, P3-05, FIX-001 | done | agent-4dd2 | wp/P5-09-page-consume | 2026-12-14 |
| [P5-10](work-packages/P5-10-pages-transfer-inventory.md) | Pages: transfer & inventory | L | opus | xhigh | base | P4-11, P4-03, P4-04, P4-06, P4-07, P3-05, FIX-001 | done | agent-1b98 | wp/P5-10-pages-transfer-inventory | 2026-12-13 |
| [P5-11](work-packages/P5-11-pages-stock-journal-journal-summary-spendings-re.md) | Pages: stock journal, journal summary, spendings report | M | opus | xhigh | base | P4-11, P3-04, P3-05, P4-09, FIX-001 | done | agent-21c6 | wp/P5-11-pages-stock-journal-journal | 2026-12-13 |
| [P5-12](work-packages/P5-12-pages-shopping-list-list-form-item-form-settings.md) | Pages: shopping list, list form, item form, settings | L | opus | xhigh | base | P4-11, P2-09, P4-04, P4-06, P4-07, FIX-001 | done | agent-657b | wp/P5-12-pages-shopping-list-list | 2026-12-14 |
| [P5-13](work-packages/P5-13-page-recipes-overview.md) | Page: recipes overview | L | opus | xhigh | B2 | P4-11, P3-08, P3-02, P4-09 | done | agent-7f5c | wp/P5-13-page-recipes-overview | 2026-12-14 |
| [P5-14](work-packages/P5-14-pages-recipe-form-ingredient-form-recipe-setting.md) | Pages: recipe form, ingredient form, recipe settings | M | opus | xhigh | B2 | P4-11, P3-08, P3-02, P2-18, P4-04, P4-06, P4-09 | done | agent-3b4d | wp/P5-14-pages-recipe-form-ingredient | 2026-12-14 |
| [P5-15](work-packages/P5-15-pages-meal-plan-sections.md) | Pages: meal plan & sections | L | opus | xhigh | B2 | P4-11, P3-02, P3-08, P4-05 | done | agent-1855 | wp/P5-15-pages-meal-plan-sections | 2026-12-13 |
| [P5-16](work-packages/P5-16-pages-chores-overview-tracking-journal-list-form.md) | Pages: chores (overview, tracking, journal, list, form, settings) | L | opus | xhigh | B3 | P4-11, P3-09, P3-02, P4-03, P4-04, P4-12 | done | agent-d97e | wp/P5-16-pages-chores | 2026-12-14 |
| [P5-17](work-packages/P5-17-pages-batteries-overview-tracking-journal-list-f.md) | Pages: batteries (overview, tracking, journal, list, form, settings) | M | — | — | dropped | P4-11 | abandoned | — | — | 2026-12-12 |
| [P5-18](work-packages/P5-18-pages-tasks-task-form-categories-settings.md) | Pages: tasks, task form, categories, settings | M | — | — | dropped | P4-11 | abandoned | — | — | 2026-12-12 |
| [P5-19](work-packages/P5-19-pages-equipment.md) | Pages: equipment | S | — | — | dropped | P4-11 | abandoned | — | — | 2026-12-12 |
| [P5-20](work-packages/P5-20-page-calendar.md) | Page: calendar | M | — | — | dropped | P4-11 | abandoned | — | — | 2026-12-12 |

## Phase 6 – Cross-cutting features

| WP | Title | Size | Model | Effort | Release | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| [P6-01](work-packages/P6-01-client-runtime-behaviours-web-manifest.md) | Client runtime behaviours & web manifest | M | opus | xhigh | B5 | P1-13, P2-21 | done | agent-8251 | wp/P6-01-client-runtime-behaviours-web | 2026-12-13 |
| [P6-02](work-packages/P6-02-ldap-authentication-provider.md) | LDAP authentication provider | S | — | — | dropped | P1-09 | abandoned | — | — | 2026-12-12 |
| [P6-03](work-packages/P6-03-demo-mode-demo-data-generator.md) | Demo mode & demo data generator | M | — | — | dropped | P1-10 | abandoned | — | — | 2026-12-12 |

## Phase 7 – Data migration & operations

| WP | Title | Size | Model | Effort | Release | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| [P7-01](work-packages/P7-01-sqlite-mongodb-importer.md) | SQLite -> MongoDB importer | L | — | — | dropped | P1-12 | abandoned | — | — | 2026-12-12 |
| [P7-02](work-packages/P7-02-config-php-conversion-settings-compatibility.md) | config.php conversion & settings compatibility | S | — | — | dropped | P1-03 | abandoned | — | — | 2026-12-12 |
| [P7-03](work-packages/P7-03-docker-compose-backups-upgrades.md) | Docker, compose & backups | M | opus | xhigh | base | P1-01, P1-04 | done | agent-778d | wp/P7-03-docker-compose-backups | 2026-12-13 |
| [P7-04](work-packages/P7-04-documentation-admin-developer.md) | Documentation (admin & developer) | M | — | — | — | P7-03 | split | — | — | 2026-12-12 |
| [P7-04a](work-packages/P7-04a-deployment-guide-base.md) | Deployment guide (base version) | S | opus | xhigh | base | P7-03 | done | agent-98d2 | wp/P7-04a-deployment-guide | 2026-12-13 |
| [P7-04b](work-packages/P7-04b-documentation-admin-developer.md) | Documentation (admin & developer) | S | opus | xhigh | C | P7-04a, P2-17 | done | agent-38fc | wp/P7-04b-documentation | 2026-12-13 |

## Phase 8 – Verification & cutover

| WP | Title | Size | Model | Effort | Release | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| [P8-01](work-packages/P8-01-full-api-compatibility-verification.md) | Full API compatibility verification | M | — | — | dropped | P1-08 | abandoned | — | — | 2026-12-12 |
| [P8-02](work-packages/P8-02-cross-domain-e2e-journeys.md) | Cross-domain E2E journeys | M | — | — | — | — | split | — | — | 2026-12-12 |
| [P8-02a](work-packages/P8-02a-e2e-journeys-base.md) | E2E journeys: base version | M | opus | xhigh | base | P5-01, P5-02, P5-04, P5-05, P5-06, P5-07, P5-08, P5-09, P5-10, P5-11, P5-12 | done | agent-4908 | wp/P8-02a-e2e-journeys-base-version | 2026-12-14 |
| [P8-02b](work-packages/P8-02b-e2e-journeys-upgrades.md) | E2E journeys: upgrades | M | opus | xhigh | C | P8-02a, all P5 | done | agent-2271 | wp/P8-02b-e2e-journeys-upgrades | 2026-12-14 |
| [P8-03](work-packages/P8-03-performance-large-datasets.md) | Performance smoke check | S | opus | xhigh | C | all P3 | done | agent-5c63 | wp/P8-03-performance-smoke-check | 2026-12-13 |
| [P8-04](work-packages/P8-04-security-review-permission-coverage.md) | Security review & permission coverage | M | — | — | — | — | split | — | — | 2026-12-12 |
| [P8-04a](work-packages/P8-04a-security-smoke-review-base.md) | Security smoke review: base version | M | opus | xhigh | base | P3-02, P3-04, P3-05, P2-01, P2-09, P2-21, P5-01, P5-02 | done | agent-6290 | wp/P8-04a-security-smoke-review-base | 2026-12-14 |
| [P8-04b](work-packages/P8-04b-security-review-full.md) | Security review & permission coverage (full) | M | opus | xhigh | C | P8-04a, all P3, all P5 | done | agent-e262 | wp/P8-04b-security-review-permission-coverage | 2026-12-14 |
| [P8-05](work-packages/P8-05-ux-accessibility-responsive-review.md) | UX, accessibility & responsive review | M | opus | xhigh | C | all P5 | done | agent-4450 | wp/P8-05-ux-accessibility-responsive-review | 2026-12-14 |
| [GATE-BASE](work-packages/GATE-BASE-human-go-no-go-base-version.md) | Human go/no-go: base version live | S | human | — | base | P8-02a, P8-04a, P7-03, P7-04a | todo | human | — | 2026-12-12 |
| [GATE-2](work-packages/GATE-2-human-go-no-go-for-cutover.md) | Human go/no-go for cutover | S | human | — | C | P8-02b, P8-03, P8-04b, P8-05, P6-01, P7-04b | todo | human | — | — |
| [P8-06](work-packages/P8-06-cutover-remove-php-relocate-shared-assets-finali.md) | Cutover: remove PHP, relocate shared assets, finalize repo | L | opus | xhigh | C | GATE-2 | todo | — | — | — |

## Fixes & discovered work

Rows for `FIX-NNN` and `ADD-NNN` WPs (PROTOCOL section 8). Keep in creation order. Same columns as above.

| WP | Title | Size | Model | Effort | Release | Depends on | Status | Owner | Branch | Updated |
|---|---|---|---|---|---|---|---|---|---|---|
| [FIX-001](work-packages/FIX-001-verify-base-ui-capture-notes.md) | Verify base UI capture notes against the runner | M | sonnet | medium | base | P0-04a, P0-04b | done | — | wp/FIX-001-verify-base-ui-capture | 2026-12-12 |
| [FIX-002](work-packages/FIX-002-toolchain-follow-ups.md) | Toolchain follow-ups: API type generation scripts, harness CI | S | opus | xhigh | base | — | done | agent-4ade | wp/FIX-002-toolchain-follow-ups-api | 2026-12-13 |
| [FIX-003](work-packages/FIX-003-stock-write-round-trips.md) | Cut MongoDB round trips of stock bookings and product details | S | opus | xhigh | C | — | done | agent-193a | wp/FIX-003-cut-mongodb-round-trips | 2026-12-14 |
| [FIX-004](work-packages/FIX-004-docker-image-version-json-changelog.md) | Ship version.json and changelog/ in the Docker image | S | opus | xhigh | base | — | done | agent-028e | wp/FIX-004-ship-version-json-and | 2026-12-14 |
| [FIX-005](work-packages/FIX-005-standalone-traces-whole-project.md) | Stop next build tracing the whole project into the standalone output | S | opus | xhigh | base | — | done | agent-b173 | wp/FIX-005-stop-next-build-tracing | 2026-12-14 |
| [FIX-006](work-packages/FIX-006-csrf-guard-unsafe-api-methods.md) | Reject cross-origin writes to the cookie-authenticated API | S | opus | xhigh | base | — | done | agent-f7c5 | wp/FIX-006-reject-cross-origin-writes | 2026-12-14 |
| [FIX-007](work-packages/FIX-007-auth-hardening-follow-ups.md) | Auth hardening: login throttling, proxy header trust, cookie and response headers | M | opus | xhigh | C | — | done | agent-efee | wp/FIX-007-auth-hardening-login-throttling | 2026-12-14 |
| [FIX-008](work-packages/FIX-008-accessibility-fixes-from-ux-review.md) | Accessibility fixes from the UX review | M | opus | xhigh | C | — | done | agent-00b6 | wp/FIX-008-accessibility-fixes-from-the | 2026-12-14 |
| [FIX-009](work-packages/FIX-009-phone-ergonomics-touch-targets-filters.md) | Phone ergonomics: touch targets and collapsible filters | M | opus | xhigh | C | FIX-008 | done | agent-6d64 | wp/FIX-009-phone-ergonomics-touch-targets | 2026-12-14 |
| [FIX-010](work-packages/FIX-010-stock-journal-empty-name-crash.md) | Stock journal pages crash on a product with an empty name | S | opus | xhigh | base | — | done | agent-3ee3 | wp/FIX-010-stock-journal-pages-crash | 2026-12-15 |
| [FIX-011](work-packages/FIX-011-external-lookup-empty-product-name.md) | External barcode lookup creates products without a name | S | opus | xhigh | base | — | done | agent-3ee3 | wp/FIX-011-external-barcode-lookup-creates | 2026-12-15 |
| [FIX-012](work-packages/FIX-012-upc-a-leading-zero-and-scan-camera-options.md) | UPC-A barcodes gain a leading 0 when scanned; camera options on /scan | S | opus | xhigh | base | — | done | agent-a34d | wp/FIX-012-upc-a-barcodes-gain | 2026-12-19 |
| [FIX-013](work-packages/FIX-013-zxing-wasm-camera-fallback.md) | Camera scanning fallback: zxing-wasm instead of @zxing/browser | S | opus | xhigh | base | — | done | agent-a34d | wp/FIX-013-camera-scanning-fallback-zxing | 2026-12-19 |
| [ADD-001](work-packages/ADD-001-quick-scan-page.md) | Quick scan page for back-to-back stock actions | L | opus | xhigh | B4 | — | done | agent-a34d | wp/ADD-001-quick-scan-page-for | 2026-12-19 |
| [ADD-002](work-packages/ADD-002-back-navigation.md) | Back navigation and stock page links | L | opus | xhigh | C | — | in-progress | agent-afe7 | wp/ADD-002-back-navigation-and-stock | 2026-12-19 |

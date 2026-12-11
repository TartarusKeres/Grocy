# Target directory layout and ownership map

This tree is binding. P1-02 creates every file marked *stub*. The owner column shows which WP may write each path (PROTOCOL section 5). For exact per-file owners, see the inventories in [../reference/](../reference/README.md).

```text
<repo root>
├── migration-plan/                     this plan (PROTOCOL section 8)
├── oracle/                             legacy oracle tooling, removed at cutover
│   ├── README.md                       P0-01
│   ├── legacy-runner/                  P0-01  run PHP Grocy with a frozen clock
│   ├── fixtures/<name>/                P0-02  grocy.db, storage/, dump/*.json, views/*.json
│   ├── fixtures-large/                 P8-03
│   ├── harness/                        P0-03  record/verify tool (own package.json)
│   ├── scenarios/<domain>/             Phase 3 WP of that domain (see each WP's Owns)
│   ├── golden/<domain>/                same owner as scenarios/<domain>
│   └── ui-capture/                     P0-04  screenshots + behaviour notes per route
├── web/                                the new application
│   ├── package.json, pnpm-lock.yaml    P1-01, then shared-append (PROTOCOL section 6)
│   ├── next.config.ts, tsconfig.json, eslint.config.mjs, prettier.config.mjs, components.json, postcss.config.mjs   P1-01
│   ├── .nvmrc, .prettierignore, .env.example, pnpm-workspace.yaml, AGENTS.md, README.md                         P1-01
│   ├── vitest.config.ts, playwright.config.ts                                 P1-01 creates, P1-12 owns
│   ├── Dockerfile, docker-compose.yml, docker/                                P7-03
│   ├── docs/                           P7-04
│   ├── i18n-pending/<WP-ID>.pot        each WP its own file (README: P1-10)
│   ├── public/                         P1-13 (static assets copied from legacy public/)
│   ├── scripts/
│   │   ├── create-stubs.ts             P1-02
│   │   ├── gen-api-types.ts            P1-11
│   │   ├── import-sqlite.ts, import/   P7-01
│   │   ├── convert-config.ts           P7-02
│   │   └── backup.ts                   P7-03
│   ├── tests/
│   │   ├── helpers/                    P1-12
│   │   ├── contract/runner/            P1-12
│   │   ├── e2e/<feature>.spec.ts       the Phase 5 WP of that feature
│   │   ├── e2e/journeys/               P8-02
│   │   ├── perf/                       P8-03
│   │   └── security/                   P8-04
│   └── src/
│       ├── proxy.ts                    P1-09 (Next.js middleware file)
│       ├── generated/                  P1-11 (openapi types)
│       ├── lib/
│       │   ├── utils.ts                P1-01 (shadcn cn helper)
│       │   ├── not-implemented.ts      P1-02
│       │   ├── format/                 P1-10
│       │   └── grocycode/              P2-19 (isomorphic)
│       ├── i18n/                       P1-10 (client provider, useT)
│       ├── client/api/                 P1-11 (typed fetch client, query setup)
│       ├── components/
│       │   ├── ui/                     P1-13, then shared-append (shadcn add)
│       │   ├── layout/                 P1-13 (sidebar, top bar)
│       │   ├── providers/              P1-13 (theme, query, i18n, toaster, confirm, user settings store)
│       │   ├── placeholder/            P1-13 (NotMigrated)
│       │   ├── runtime/                P6-01 (db-change reload, wake lock, sounds, clock, custom css/js)
│       │   └── grocy/<component>/      one Phase 4 WP per folder (see phase-4)
│       ├── features/<feature>/         one Phase 5 WP per folder (page-specific components, server loaders)
│       ├── app/
│       │   ├── layout.tsx              P1-01 creates (html/body only), P1-13 owns afterwards (lang, dir, theme class)
│       │   ├── page.tsx                P1-13 (redirect to ENTRY_PAGE)
│       │   ├── globals.css, not-found.tsx, error.tsx, global-error.tsx   P1-13
│       │   ├── (public)/login/page.tsx P5-01
│       │   ├── logout/route.ts         P1-09
│       │   ├── manifest/route.ts       P6-01
│       │   ├── (dev)/ui-gallery/       P4-11 (dev only)
│       │   ├── (app)/layout.tsx        P1-13 (app shell)
│       │   ├── (app)/<legacy route>/page.tsx   stub; owner per reference/ui-routes.md
│       │   ├── (app)/**/grocycode/route.ts     P2-19
│       │   ├── (app)/api/page.tsx      P5-01 (Swagger UI at /api)
│       │   └── api/**/route.ts         stub; owner per reference/api-endpoints.md
│       │       └── [...notFound]/route.ts      P1-08
│       └── server/                     server-only code
│           ├── contracts/              P1-02 (frozen after GATE-1)
│           ├── config/, clock.ts, log.ts       P1-03
│           ├── db/*.ts                 P1-04 (connection, counters, transaction, repository, hook runner, changed time)
│           ├── db/migrations/          P1-04
│           ├── db/models/index.ts      P1-02
│           ├── db/models/<table>.ts    P1-05 / P1-06 (see db-tables.md)
│           ├── db/legacy-import/       P1-12 (mapping core reused by P7-01)
│           ├── readmodels/index.ts     P1-02
│           ├── readmodels/<view>.ts    stub; owner per db-views.md
│           ├── hooks/index.ts          P1-02 (ordered registry)
│           ├── hooks/<table>/<trigger>.ts      stub; owner per db-triggers.md
│           ├── query/                  P1-07
│           ├── api/                    P1-08 (apiRoute, responses, errors, CORS, sanitizer, exposure)
│           ├── auth/                   P1-09 (except providers/ldap/ → P6-02)
│           ├── i18n/                   P1-10
│           ├── plugins/                P2-17
│           └── services/
│               ├── users/              P2-01
│               ├── userfields/         P2-02
│               ├── quantity-units/     P2-03
│               ├── products/           P2-04
│               ├── stock/queries/      P2-05
│               ├── stock/history/      P2-06
│               ├── stock/bookings/{common,add,inventory,edit,compact}/   P2-07
│               ├── stock/bookings/{consume,open,transfer,undo}/          P2-08
│               ├── shopping-list/      P2-09
│               ├── recipes/resolution/ P2-10
│               ├── recipes/operations/ P2-11
│               ├── meal-plan/          P2-12
│               ├── chores/             P2-13
│               ├── batteries/          P2-14
│               ├── tasks/, equipment/  P2-15
│               ├── calendar/           P2-16
│               ├── barcode-lookup/     P2-17
│               ├── files/              P2-18
│               ├── grocycode/          P2-19
│               ├── printing/           P2-20
│               ├── system/             P2-21
│               └── demo-data/          P6-03
└── (legacy PHP app: controllers/, services/, views/, public/, migrations/, localization/, …)   read-only until P8-06
```

## Phase 4 component folders (`web/src/components/grocy/`)

| Folder | WP |
|---|---|
| `data-table/` | P4-01 |
| `form/`, `number-input/` | P4-02 |
| `date-picker/` | P4-03 |
| `product-picker/` | P4-04 |
| `pickers/` | P4-05 |
| `product-amount-picker/` | P4-06 |
| `cards/product-card/` | P4-07 |
| `cards/chore-card/`, `cards/battery-card/`, `cards/calendar-card/` | P4-12 |
| `userfields/` | P4-08 |
| `charts/`, `rich-text/` | P4-09 |
| `barcode-scanner/` | P4-10 |
| `page-templates/` | P4-11 |

## Phase 5 feature folders (`web/src/features/`)

| Folder | WP |
|---|---|
| `system/` | P5-01 |
| `users/` | P5-02 |
| `userfields/` | P5-03 |
| `master-data/` | P5-04 |
| `products/` | P5-05 |
| `product-form/` | P5-06 |
| `stock-overview/` | P5-07 |
| `purchase/` | P5-08 |
| `consume/` | P5-09 |
| `transfer-inventory/` | P5-10 |
| `stock-journal/` | P5-11 |
| `shopping-list/` | P5-12 |
| `recipes/` | P5-13 |
| `recipe-form/` | P5-14 |
| `meal-plan/` | P5-15 |
| `chores/` | P5-16 |
| `batteries/` | P5-17 |
| `tasks/` | P5-18 |
| `equipment/` | P5-19 |
| `calendar/` | P5-20 |

## Route segment naming rules

- Legacy `{param}` becomes `[param]`.
- Next.js forbids different slug names at the same level. Rename:
  - `{productIdToKeep}` → `[productId]`
  - `{choreIdToKeep}` → `[choreId]`
- Static segments win over dynamic ones (`by-barcode`, `executions`, `charge-cycles`, `fulfillment`), which matches Slim's matching for all legacy routes.

## Cutover (P8-06)

1. Move into `web/`:
   - `localization/` → `web/localization/`
   - `grocy.openapi.json` → `web/openapi/grocy.openapi.json`
   - `changelog/` → `web/changelog/`
   - `docs/*.md` → `web/docs/legacy/`
2. Update the path config.
3. Remove the PHP app, `oracle/`, and the PHP-only tooling.
4. The human decides whether to hoist `web/` to the repository root.

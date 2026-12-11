# Dependencies: legacy → new

P1-01 installs everything in the "New package(s)" columns, with exact versions pinned at the time it runs. Adding packages later follows PROTOCOL section 6.

## Server (Composer → npm)

| Legacy (composer.json) | Purpose | New package(s) | Used by |
|---|---|---|---|
| slim/slim, slim/psr7, slim/http, php-di/php-di | HTTP routing, DI | Next.js route handlers, AsyncLocalStorage context | P1-08 |
| webman/blade | templates | React Server Components | Phase 5 |
| morris/lessql (fork), PDO SQLite | DB access | `mongoose`, `mongodb` | P1-04 |
| — | importer and SQLite oracle in tests | `better-sqlite3` | P1-12, P7-01 |
| gettext/gettext (fork) | translations | `gettext-parser` (+ own plural-forms evaluator) | P1-10 |
| eluceo/ical | iCal feed | `ical-generator` | P2-16 |
| erusev/parsedown | changelog markdown | `marked` (server) or `react-markdown` | P2-21, P5-01 |
| ezyang/htmlpurifier | input sanitising | `sanitize-html` | P1-08 |
| gumlet/php-image-resize | picture downscaling | `sharp` | P2-18 |
| guzzlehttp/guzzle | outgoing HTTP | native `fetch` | P2-17, P2-20 |
| interficieis/php-barcode | barcode images | `bwip-js` | P2-19 |
| mike42/escpos-php | thermal printer | `node-thermal-printer` (or an ESC/POS encoder + `net`/`fs`) | P2-20 |
| ramsey/uuid | UUIDs | `crypto.randomUUID` | — |
| PHP `password_hash` / `password_verify` | password hashing | `@node-rs/argon2` (prebuilt, no node-gyp), `bcryptjs` | P1-09 |
| PHP ldap extension | LDAP auth | `ldapts` | P6-02 |
| — | validation | `zod` | all |
| — | logging | `pino` | P1-03 |

## Client (Yarn → npm)

See [frontend-components.md](frontend-components.md) for the full mapping. Packages:

`react`, `react-dom`, `next`, `tailwindcss`, `@tailwindcss/postcss`, shadcn/ui dependencies (`radix-ui` / `@radix-ui/*`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, `cmdk`, `vaul`, `react-day-picker`, `sonner`), `@tanstack/react-table`, `@tanstack/react-query`, `react-hook-form`, `@hookform/resolvers`, `date-fns`, `@fullcalendar/react`, `@fullcalendar/core`, `@fullcalendar/daygrid`, `@fullcalendar/timegrid`, `@fullcalendar/interaction`, `chart.js`, `react-chartjs-2`, `chartjs-plugin-datalabels`, `chartjs-plugin-trendline`, `@tiptap/react`, `@tiptap/starter-kit`, `swagger-ui-react`, `@zxing/browser`, `@zxing/library`, `@fortawesome/fontawesome-free` (CSS only, for user entity icons), `openapi-fetch`, `qrcode` (API key QR, P5-01).

## Dev and test

`typescript`, `@types/*`, `eslint`, `eslint-config-next`, `typescript-eslint`, `prettier`, `prettier-plugin-tailwindcss`, `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`, `mongodb-memory-server`, `@playwright/test`, `@axe-core/playwright`, `openapi-typescript`, `tsx`, `yaml`.

## Not to be used (decided)

| Package | Reason |
|---|---|
| `next-auth` / `auth.js` | ADR-007 |
| `i18next` / `next-intl` | ADR-008 |
| `moment`, `jquery`, `bootstrap` | replaced (ADR-005) |
| `prisma`, `drizzle`, `typeorm` | ADR-002 (MongoDB + Mongoose) |

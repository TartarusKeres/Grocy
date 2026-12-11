# Target architecture overview

Related: [directory-layout.md](directory-layout.md) · [data-model.md](data-model.md) · [conventions.md](conventions.md) · [ui-guidelines.md](ui-guidelines.md)

## Layers

```mermaid
flowchart TB
  subgraph Clients
    B[Browser UI<br/>React client components]
    T[Third-party clients<br/>Home Assistant, apps, scripts]
  end

  subgraph Next["Next.js app (web/)"]
    PX[proxy.ts<br/>cookie presence redirect]
    P[Pages / layouts<br/>Server Components<br/>src/app/(app)/**]
    A[REST route handlers<br/>src/app/api/**<br/>apiRoute wrapper]
    F[Feature server loaders<br/>src/features/*/server]
    S[Domain services<br/>src/server/services/**]
    RM[Read models<br/>src/server/readmodels/*<br/>= legacy SQL views]
    REPO[Repository + hook runner<br/>src/server/db]
    H[Hooks<br/>src/server/hooks/**<br/>= legacy SQL triggers]
    M[Mongoose models<br/>src/server/db/models/*]
    X[Cross-cutting: config, clock, auth, i18n, query engine]
  end

  DB[(MongoDB replica set)]
  FS[(data/ dir<br/>storage, plugins, overrides)]
  EXT[External: OpenFoodFacts, label webhook, ESC/POS printer, LDAP]

  B -- "reads (RSC payload)" --> PX --> P --> F --> S
  B -- "writes (typed fetch)" --> A
  T -- "REST (API key / cookie)" --> A
  A --> S
  S --> RM --> M
  S --> REPO --> H
  H --> REPO
  REPO --> M --> DB
  S --> FS
  S --> EXT
  X -.-> P & A & S
```

## Request flows

### Page request (read)

1. `proxy.ts` redirects to `/login` when no session cookie is present and auth is enabled.
2. `(app)/layout.tsx` (P1-13) resolves the request context through the auth module: user, permissions, locale and user settings. If the session is invalid, it redirects.
3. `page.tsx` calls feature loaders or services, for example `getCurrentStock(ctx)`. Those use read models, which use models. No HTTP round-trip.
4. Serialisable props go to client components, which render with shadcn/ui and the Grocy components.

### UI mutation (write)

1. A client component calls the typed API client (P1-11), for example `POST /api/stock/products/12/consume`.
2. The route handler runs `apiRoute()` (P1-08): CORS, auth (P1-09), permission check, body parsing and sanitising, context setup.
3. The handler calls a service, for example `consumeProduct()` (P2-08), inside `withTransaction`.
4. The service writes through the repository. Hooks fire (ADR-004), the caches update, the DB-changed time is bumped, and the transaction commits.
5. A JSON response goes back. The client invalidates its TanStack Query keys and calls `router.refresh()` for server data.

### Third-party API call

Same as the UI mutation path, with API key auth. The contract tests (ADR-003) guarantee identical behaviour.

## Key cross-cutting mechanisms

| Mechanism | Where | Replaces (legacy) |
|---|---|---|
| Request context (AsyncLocalStorage) | `src/server/contracts` (P1-02), auth (P1-09) | `define('GROCY_USER_ID')`, global constants |
| Clock (`clock.now()`, `GROCY_FAKE_NOW`) | `src/server/clock.ts` (P1-03) | `date()`, `time()`, `datetime('now','localtime')` |
| Transactions | `src/server/db/transaction.ts` (P1-04) | PDO `beginTransaction` |
| Hook runner | `src/server/db` (P1-04) | SQLite triggers |
| Query engine | `src/server/query` (P1-07) | LessQL `where()` built from `query[]` |
| Sanitiser | `src/server/api` (P1-08) | HTMLPurifier |
| Translator | `src/server/i18n`, `src/i18n` (P1-10) | `LocalizationService`, `gettext-translator` JS |
| DB-changed time | `src/server/db` (P1-04) | SQLite file mtime |

## Runtime topology (production)

```mermaid
flowchart LR
  RP[Reverse proxy<br/>optional auth header] --> APP[grocy-web container<br/>node server.js<br/>/data volume]
  APP --> MDB[(mongo container<br/>--replSet rs0<br/>volume)]
  APP --> LP[Label printer webhook]
  APP --> TP[ESC/POS printer<br/>tcp or /dev/usb/lp0]
```

P7-03 delivers the compose file. Backups combine `mongodump` with an archive of `data/storage`.

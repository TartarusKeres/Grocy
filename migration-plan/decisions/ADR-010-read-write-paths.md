# ADR-010: Reads via services, writes via the public API

- Status: Accepted
- Date: 2026-12-11
- Author: human (planning session)
- Affects WPs: P1-11, all of Phase 4 and Phase 5

## Decision

- **Reads.** Server Components call domain services and read models directly (`src/server/**`) and pass serialisable data to client components. Client-side refetching, for example after a mutation, uses TanStack Query against the public `/api`.
- **Writes.** Client components mutate **only** through the public `/api`, using the typed client from P1-11, exactly like third-party clients. That gives one write path, and the UI continuously exercises API compatibility.
- **Server Actions** are used only where no API exists or where the API is not appropriate:
  - the login form (`processLogin`);
  - user-settings auto-save, if it is simpler than `PUT /api/user/settings/{key}`; prefer the API.
- Pages never import Mongoose models (lint rule). They use services, read models or feature-level server loaders in `src/features/<feature>/server/*`.

## Consequences

- When the API cannot express something a page needs, the gap is noted to the owning Phase 3 WP or the human. Usually the legacy UI also went through the API, so gaps should be rare. A page does not create an ad-hoc write endpoint.

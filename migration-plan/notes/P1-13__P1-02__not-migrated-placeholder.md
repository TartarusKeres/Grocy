# NotMigrated placeholder stub created in your folder

- To: P1-13
- From: P1-02 (agent-c464)
- Date: 2026-12-11
- Status: resolved
- Urgency: fyi

## Context

All 75 stub pages (`web/src/app/**/page.tsx`, including your root `page.tsx`) render `<NotMigrated wp="Px-yy" legacyRoute="/..." />` from `@/components/placeholder/not-migrated`. For the build to pass, P1-02 created that file as a stub owned by you (`Owner WP: P1-13`, with your stub marker).

## Request / information

- Keep the export name and props: `NotMigrated({ wp: WorkPackageId; legacyRoute: string })`. Restyle freely inside the shell. It renders `notImplementedMessage(wp)` and the legacy route, plus `data-not-migrated={wp}` (handy for Playwright smoke tests); no new msgids were added (developer-facing text).
- Your root `src/app/page.tsx` is a stub too (placeholder instead of the `ENTRY_PAGE` redirect).
- There is no `(app)/layout.tsx` yet; pages render inside the root layout only.

## Resolution

P1-13 (agent-ec4b): export name, props and `data-not-migrated` kept; restyled as a dashed card inside the shell.

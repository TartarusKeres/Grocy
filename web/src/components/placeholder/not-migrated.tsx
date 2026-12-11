// Owner WP: P1-13
// Placeholder rendered by every stub page until its owner WP migrates the page.
// Minimal version created by P1-02 so that stub pages build; P1-13 restyles it inside the app shell.
// Stub created by P1-02: Not implemented (WP P1-13)
import type { WorkPackageId } from "@/lib/not-implemented";
import { notImplementedMessage } from "@/lib/not-implemented";

export interface NotMigratedProps {
  /** The work package that owns the page. */
  readonly wp: WorkPackageId;
  /** The legacy route the page replaces, for example `/stockoverview`. */
  readonly legacyRoute: string;
}

/** Developer-facing placeholder: names the legacy route and the owning work package. */
export function NotMigrated({ wp, legacyRoute }: NotMigratedProps) {
  return (
    <main className="mx-auto max-w-xl p-8" data-not-migrated={wp}>
      <h1 className="text-xl font-medium">{notImplementedMessage(wp)}</h1>
      <p className="mt-2 font-mono text-sm text-muted-foreground">{legacyRoute}</p>
    </main>
  );
}

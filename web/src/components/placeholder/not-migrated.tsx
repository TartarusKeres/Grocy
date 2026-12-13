// Owner WP: P1-13
// Placeholder rendered by every stub page until its owner WP migrates the page.
import { Construction } from "lucide-react";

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
    <section
      className="mx-auto mt-8 flex max-w-xl flex-col items-center gap-3 rounded-xl border border-dashed p-8 text-center"
      data-not-migrated={wp}
      aria-labelledby="not-migrated-title"
    >
      <Construction aria-hidden="true" className="size-8 text-muted-foreground" />
      <h1 id="not-migrated-title" className="text-xl font-medium">
        {notImplementedMessage(wp)}
      </h1>
      <p className="font-mono text-sm text-muted-foreground">{legacyRoute}</p>
    </section>
  );
}

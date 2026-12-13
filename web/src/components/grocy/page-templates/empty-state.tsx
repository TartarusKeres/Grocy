// Owner WP: P4-11
/** Empty state with a call to action: pass it to `DataTable emptyState` or render it alone. */
import { InboxIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { PageActionButton, type PageAction } from "./page-header";

export interface EmptyStateProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  /** Usually the page's primary action ("Add"). */
  readonly action?: PageAction;
  readonly icon?: ReactNode;
  readonly className?: string;
}

export function EmptyState({ title, description, action, icon, className }: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        "flex flex-col items-center gap-2 rounded-xl border border-dashed p-8 text-center",
        className,
      )}
    >
      <span aria-hidden="true" className="text-muted-foreground [&_svg]:size-8">
        {icon ?? <InboxIcon />}
      </span>
      <p className="font-medium">{title}</p>
      {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      {action ? (
        <div className="mt-2">
          <PageActionButton action={action} />
        </div>
      ) : null}
    </div>
  );
}

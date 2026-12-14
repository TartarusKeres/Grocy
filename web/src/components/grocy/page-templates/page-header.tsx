// Owner WP: P4-11
/**
 * The page chrome every template shares: `<h1>` title, optional description and the action area
 * (one primary action, secondary actions as `outline`/`ghost`). No hooks: usable from server
 * components.
 */
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  readonly title: ReactNode;
  /** Muted line under the title. */
  readonly description?: ReactNode;
  /** Buttons on the right (wraps below the title on mobile). */
  readonly actions?: ReactNode;
  readonly className?: string;
  /** `id` of the `<h1>`, for `aria-labelledby`. */
  readonly titleId?: string;
}

export function PageHeader({ title, description, actions, className, titleId }: PageHeaderProps) {
  return (
    <header
      data-slot="page-header"
      className={cn("flex flex-wrap items-start justify-between gap-x-4 gap-y-2", className)}
    >
      <div className="grid min-w-0 gap-1">
        <h1 id={titleId} className="text-2xl font-medium tracking-tight">
          {title}
        </h1>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

/** Where a page action leads: a route (`href`) or a client handler (`onSelect`). */
export interface PageAction {
  readonly label: string;
  readonly icon?: ReactNode;
  readonly href?: string;
  readonly onSelect?: () => void;
  readonly disabled?: boolean;
}

/**
 * The single primary action of a view (`default` variant), for example "Add" on a list page.
 * `secondary` renders the `outline` variant for the other header actions.
 */
export function PageActionButton({
  action,
  secondary = false,
}: {
  readonly action: PageAction;
  readonly secondary?: boolean;
}) {
  const variant = secondary ? "outline" : "default";
  if (action.href && !action.disabled) {
    return (
      <Button asChild variant={variant} size="lg" data-primary-action={secondary ? undefined : ""}>
        <Link href={action.href}>
          {action.icon}
          {action.label}
        </Link>
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant={variant}
      size="lg"
      data-primary-action={secondary ? undefined : ""}
      disabled={action.disabled}
      onClick={action.onSelect}
    >
      {action.icon}
      {action.label}
    </Button>
  );
}

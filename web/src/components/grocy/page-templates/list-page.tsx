// Owner WP: P4-11
/**
 * ListPage: master data lists (products, locations, chores, users …). Title with the primary "Add"
 * action, a filter bar, then the DataTable (row action menu: edit, delete, extra actions) with an
 * `EmptyState`. Layout only: server-compatible; the table and filters are client components.
 *
 * ```tsx
 * <ListPage title="Locations" primaryAction={{ label: "Add", href: "/location/new" }}
 *   filters={<FilterBar><SearchFilter … /><SwitchFilter label="Show disabled" … /></FilterBar>}>
 *   <DataTable tableId="locations-table" … emptyState={<EmptyState title="No locations yet" />} />
 * </ListPage>
 * ```
 */
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { PageActionButton, PageHeader, type PageAction, type PageBack } from "./page-header";

export interface ListPageProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  /** The one primary action, normally "Add". */
  readonly primaryAction?: PageAction;
  /** Further header actions (outline buttons, menus), shown before the primary action. */
  readonly actions?: ReactNode;
  /** Usually a `<FilterBar>`. */
  readonly filters?: ReactNode;
  /** The DataTable. */
  readonly children: ReactNode;
  readonly className?: string;
  /** "Back" above the title on a second-level screen (ADD-002). */
  readonly back?: PageBack;
}

export function ListPage({
  title,
  description,
  primaryAction,
  actions,
  filters,
  children,
  className,
  back,
}: ListPageProps) {
  return (
    <div data-template="list-page" className={cn("grid min-w-0 gap-4", className)}>
      <PageHeader
        title={title}
        description={description}
        back={back}
        actions={
          actions || primaryAction ? (
            <>
              {actions}
              {primaryAction ? <PageActionButton action={primaryAction} /> : null}
            </>
          ) : undefined
        }
      />
      {filters}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

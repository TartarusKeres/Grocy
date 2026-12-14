"use client";
// Owner WP: P4-11
/**
 * DetailPage (sub-variant of OverviewPage): recipes. List with selectable rows on the left, the
 * detail panel on the right on ≥ lg (legacy "side by side"). Below lg only one of the two shows:
 * the list, or the selected item's detail with a "Back" button (`onBack` clears the selection).
 * Keep the selection in the URL (`?recipe=3`) so the detail can be linked and reloaded.
 */
import { ArrowLeftIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { PageHeader } from "./page-header";

export interface DetailPageProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly actions?: ReactNode;
  readonly filters?: ReactNode;
  /** The selectable list (DataTable). */
  readonly list: ReactNode;
  /** The selected item's detail; `null` when nothing is selected. */
  readonly detail: ReactNode | null;
  /** Shown in the panel on ≥ lg when nothing is selected. */
  readonly emptyDetail?: ReactNode;
  /** Clears the selection (mobile "Back"). */
  readonly onBack: () => void;
  readonly className?: string;
}

export function DetailPage({
  title,
  description,
  actions,
  filters,
  list,
  detail,
  emptyDetail,
  onBack,
  className,
}: DetailPageProps) {
  const selected = detail !== null;
  return (
    <div
      data-template="detail-page"
      className={cn("grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start", className)}
    >
      <div className={cn("grid min-w-0 gap-4", selected && "max-lg:hidden")}>
        <PageHeader title={title} description={description} actions={actions} />
        {filters}
        <div className="min-w-0">{list}</div>
      </div>
      <section
        aria-label="Details"
        className={cn("grid min-w-0 gap-3 lg:sticky lg:top-4", !selected && "max-lg:hidden")}
      >
        {selected ? (
          <>
            {/* FIX-008 A6: the page h1 is hidden below lg while a detail is open. */}
            <h1 className="sr-only lg:hidden">{title}</h1>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              className="justify-self-start lg:hidden"
              onClick={onBack}
            >
              <ArrowLeftIcon aria-hidden="true" />
              Back
            </Button>
            {detail}
          </>
        ) : (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            {emptyDetail}
          </div>
        )}
      </section>
    </div>
  );
}

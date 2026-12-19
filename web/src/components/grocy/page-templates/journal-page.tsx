"use client";
// Owner WP: P4-11
/**
 * JournalPage: stock journal, chores journal. Filters (date range, entity, type, user), the
 * DataTable with an Undo row action, and an optional pager below. Undone rows render struck through
 * and muted (`UNDONE_ROW_CLASS` via `rowClassName`); their Undo action is disabled.
 *
 * Paging is optional: legacy journals show every row inside the date-range filter (default 6 months)
 * without paging, so use `JournalPager` only where the API pages (decision p4-11-journal-paging).
 *
 * ```tsx
 * const undo = useJournalUndo();
 * <JournalPage title="Stock journal" filters={<FilterBar>…</FilterBar>}>
 *   <DataTable … rowClassName={(r) => (r.undone ? UNDONE_ROW_CLASS : undefined)}
 *     rowActions={(r) => [{ label: "Undo", inline: true, disabled: r.undone === 1,
 *       onSelect: () => undo({ run: () => undoBooking(r.id), onDone: refetch }) }]} />
 * </JournalPage>
 * ```
 */
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { useCallback, type ReactNode } from "react";
import { toast } from "sonner";

import { SAVE_ERROR_MESSAGE, errorDetails } from "@/components/grocy/form";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { PageHeader, type PageBack } from "./page-header";

export interface JournalPageProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly actions?: ReactNode;
  readonly filters?: ReactNode;
  /** The DataTable. */
  readonly children: ReactNode;
  /** Usually a `<JournalPager>`. */
  readonly pager?: ReactNode;
  readonly className?: string;
  /** "Back" above the title on a second-level screen (ADD-002). */
  readonly back?: PageBack;
}

export function JournalPage({
  title,
  description,
  actions,
  filters,
  children,
  pager,
  className,
  back,
}: JournalPageProps) {
  return (
    <div data-template="journal-page" className={cn("grid min-w-0 gap-4", className)}>
      <PageHeader title={title} description={description} actions={actions} back={back} />
      {filters}
      <div className="min-w-0">{children}</div>
      {pager}
    </div>
  );
}

export interface JournalPagerProps {
  /** 1-based. */
  readonly page: number;
  readonly pageCount: number;
  readonly onPageChange: (page: number) => void;
  /** Total number of entries, shown beside the page number when given. */
  readonly totalItems?: number;
}

export function JournalPager({ page, pageCount, onPageChange, totalItems }: JournalPagerProps) {
  const last = Math.max(1, pageCount);
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-end gap-2">
      <span className="text-sm text-muted-foreground" aria-live="polite">
        Page {page} of {last}
        {totalItems !== undefined ? ` (${totalItems} entries)` : null}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        aria-label="Previous"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeftIcon aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon-lg"
        aria-label="Next"
        disabled={page >= last}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRightIcon aria-hidden="true" />
      </Button>
    </nav>
  );
}

export interface JournalUndoOptions {
  /** The undo request. */
  readonly run: () => Promise<unknown>;
  /** After success (refetch / mark the row undone). */
  readonly onDone?: () => void;
  /** Confirmation question; `false` skips it. Default "Are you sure you want to undo this booking?". */
  readonly confirm?: string | false;
  /** Default: legacy "Booking successfully undone". */
  readonly successMessage?: string;
}

/**
 * Undo of one journal row: confirm, run, then the legacy success toast, or the API `error_message`
 * as error toast (legacy behaviour on failure).
 */
export function useJournalUndo(): (options: JournalUndoOptions) => Promise<boolean> {
  const confirm = useConfirm();
  return useCallback(
    async ({
      run,
      onDone,
      confirm: question = "Are you sure you want to undo this booking?",
      successMessage = "Booking successfully undone",
    }) => {
      if (question !== false && !(await confirm({ title: question }))) return false;
      try {
        await run();
      } catch (error) {
        toast.error(errorDetails(error) ?? SAVE_ERROR_MESSAGE);
        return false;
      }
      toast.success(successMessage);
      onDone?.();
      return true;
    },
    [confirm],
  );
}

"use client";
// Owner WP: P4-11
/**
 * OverviewPage: stock, chores (and other) overviews. A status summary of clickable filter chips
 * (count + label: "due soon", "overdue", "expired", "below min. stock amount"), the filter bar, then the
 * DataTable (cards on mobile through `mobileCards`) with quick-action buttons per row (inline row
 * actions). Clicking a chip selects that status filter, clicking it again clears it (legacy: the
 * status links set the status dropdown).
 *
 * ```tsx
 * const [status, setStatus] = useState<string | null>(null);
 * <OverviewPage title="Stock overview"
 *   summary={<StatusSummary items={[{ id: "expired", label: "expired", count: 2, tone: "destructive" }]}
 *     value={status} onChange={setStatus} />}
 *   filters={<FilterBar>…</FilterBar>}>
 *   <DataTable … data={rows.filter(byStatus(status))} />
 * </OverviewPage>
 * ```
 */
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { PageHeader } from "./page-header";
import { STATUS_DOT_CLASS, type StatusTone } from "./status";

export interface OverviewPageProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly actions?: ReactNode;
  /** Usually a `<StatusSummary>`. */
  readonly summary?: ReactNode;
  readonly filters?: ReactNode;
  /** The DataTable (or a card grid). */
  readonly children: ReactNode;
  readonly className?: string;
}

export function OverviewPage({
  title,
  description,
  actions,
  summary,
  filters,
  children,
  className,
}: OverviewPageProps) {
  return (
    <div data-template="overview-page" className={cn("grid min-w-0 gap-4", className)}>
      <PageHeader title={title} description={description} actions={actions} />
      {summary}
      {filters}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export interface StatusSummaryItem {
  /** Filter value passed to `onChange`. */
  readonly id: string;
  /** Legacy wording, e.g. "products are due soon" or simply "due soon". */
  readonly label: string;
  readonly count: number;
  readonly tone: StatusTone;
  /** Hidden when the count is 0 (legacy hides empty status lines). Default false. */
  readonly hideWhenZero?: boolean;
}

export interface StatusSummaryProps {
  readonly items: readonly StatusSummaryItem[];
  /** The selected chip's id, `null` = no status filter. */
  readonly value: string | null;
  readonly onChange: (value: string | null) => void;
  /** Accessible name of the chip group. Default "Status filter". */
  readonly label?: string;
}

/** Status chips (toggle buttons, one selectable at a time). */
export function StatusSummary({
  items,
  value,
  onChange,
  label = "Status filter",
}: StatusSummaryProps) {
  const visible = items.filter((item) => !(item.hideWhenZero && item.count === 0));
  if (visible.length === 0) return null;
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="status-summary"
      // Phones: one horizontally scrollable row of left-aligned chips (FIX-009 U2/U3).
      className="flex gap-2 max-md:-mx-4 max-md:overflow-x-auto max-md:px-4 max-md:pb-1 md:flex-wrap"
    >
      {visible.map((item) => {
        const active = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? null : item.id)}
            className={cn(
              "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-3 text-left text-sm whitespace-nowrap transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
              active && "border-foreground/40 bg-muted font-medium",
            )}
          >
            <span
              aria-hidden="true"
              className={cn("size-2.5 rounded-full", STATUS_DOT_CLASS[item.tone])}
            />
            {/* The visible text is the accessible name (FIX-008 A2): keep the space. */}
            <span className="tabular-nums">{item.count}</span> <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

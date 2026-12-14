// Owner WP: P5-16
/** Data the chores pages get from their server loaders (`server/loaders.ts`). */

export interface NamedOption {
  readonly id: number;
  readonly name: string;
}

/** Legacy `chores_due_soon` status of an overview row (`ChoresController::Overview`). */
export type ChoreDueType = "overdue" | "duetoday" | "duesoon" | null;

/** A date with its contextual relative time (legacy `<span>` + `<time class="timeago">`). */
export interface DateCell {
  readonly text: string;
  readonly relative: string;
}

export interface ChoresOverviewRow {
  readonly chore_id: number;
  readonly chore_name: string;
  readonly period_type: string;
  readonly track_date_only: boolean;
  /** Raw `next_estimated_execution_time` (sortable), `null` when not scheduled. */
  readonly next_estimated_execution_time: string | null;
  readonly next: DateCell | null;
  readonly last_tracked_time: string | null;
  readonly last: DateCell | null;
  readonly assigned_user_id: number | null;
  readonly assigned_user_name: string | null;
  readonly is_rescheduled: boolean;
  readonly is_reassigned: boolean;
  readonly due_type: ChoreDueType;
  /** `chores.rescheduled_date` (prefill of the reschedule dialog). */
  readonly rescheduled_date: string | null;
}

export interface ChoresOverviewData {
  readonly rows: readonly ChoresOverviewRow[];
  readonly users: readonly UserOption[];
  readonly currentUserId: number | null;
  readonly dueSoonDays: number;
  readonly swapTrackingButtons: boolean;
  readonly assignments: boolean;
  readonly counts: {
    readonly overdue: number;
    readonly duetoday: number;
    readonly duesoon: number;
    readonly assignedToMe: number;
  };
  /** `?user=<id>` (Assignment filter preset). */
  readonly userFilter: string;
}

export interface ChoresListRow {
  readonly id: number;
  readonly name: string;
  readonly period_type: string;
  readonly description: string | null;
  readonly active: number;
}

export interface ChoresJournalRow {
  readonly id: number;
  readonly chore_id: number;
  readonly chore_name: string;
  readonly tracked_time: string;
  readonly tracked: DateCell;
  readonly scheduled: DateCell | null;
  readonly created: DateCell;
  readonly done_by: string;
  readonly undone: boolean;
  readonly undone_on: DateCell | null;
  readonly skipped: boolean;
  /** Tracked later than scheduled (legacy `table-danger`). */
  readonly late: boolean;
}

export interface ChoresJournalData {
  readonly rows: readonly ChoresJournalRow[];
  readonly chores: readonly NamedOption[];
  /** `?chore=` as given (`""` = all). */
  readonly choreId: string;
  /** `?months=` as given, default `"12"`. */
  readonly months: string;
  readonly embedded: boolean;
  readonly assignments: boolean;
}

export interface TrackableChore extends NamedOption {
  readonly period_type: string;
  readonly track_date_only: boolean;
}

export interface ChoreTrackingData {
  readonly chores: readonly TrackableChore[];
  readonly users: readonly UserOption[];
  readonly currentUserId: number | null;
  readonly assignments: boolean;
}

/** A users row as the user picker wants it. */
export interface UserOption {
  readonly id: number;
  readonly username: string;
  readonly first_name: string | null;
  readonly last_name: string | null;
  readonly display_name: string;
}

/** The `chores` row the form edits (legacy column names). */
export interface ChoreFormRow {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
  readonly active: number;
  readonly period_type: string;
  readonly period_days: number | null;
  readonly period_config: string | null;
  readonly period_interval: number | null;
  readonly start_date: string | null;
  readonly assignment_type: string | null;
  readonly assignment_config: string | null;
  readonly track_date_only: number;
  readonly rollover: number;
  readonly consume_product_on_execution: number;
  readonly product_id: number | null;
  readonly product_amount: number | null;
}

export interface ChoreFormProduct {
  readonly id: number;
  readonly name: string;
  readonly barcodes: string | null;
  readonly qu_stock_name: string;
}

export interface ChoreFormData {
  readonly chore: ChoreFormRow | null;
  /** The chore was tracked at least once: the start date is locked. */
  readonly tracked: boolean;
  readonly users: readonly UserOption[];
  readonly products: readonly ChoreFormProduct[];
  readonly assignments: boolean;
  readonly stock: boolean;
}

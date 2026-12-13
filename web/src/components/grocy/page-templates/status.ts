// Owner WP: P4-11
/**
 * Semantic status tones (ui-guidelines "Status colours"). Use the same tone for the same meaning on
 * every page and always pair it with a text label: colour is never the only signal.
 */
export type StatusTone = "destructive" | "warning" | "info" | "success" | "muted";

/** Background tint for a DataTable row (`rowClassName`). Legacy `table-danger` etc. */
export const STATUS_ROW_CLASS: Readonly<Record<StatusTone, string>> = {
  destructive: "bg-destructive/10",
  warning: "bg-warning/15",
  info: "bg-info/10",
  success: "bg-success/10",
  muted: "text-muted-foreground",
};

/** Small coloured dot / chip accent. */
export const STATUS_DOT_CLASS: Readonly<Record<StatusTone, string>> = {
  destructive: "bg-destructive",
  warning: "bg-warning",
  info: "bg-info",
  success: "bg-success",
  muted: "bg-muted-foreground",
};

/** Row of an undone journal entry: struck through and muted (legacy `text-strike-through`). */
export const UNDONE_ROW_CLASS = "text-muted-foreground line-through";

// Owner WP: ADD-001
"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { MODES, type LogRow } from "../logic";

const modeLabel = (mode: LogRow["mode"]) =>
  mode === "open" ? "Opened" : (MODES.find((m) => m.mode === mode)?.label ?? mode);

function time(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export interface SessionLogProps {
  readonly rows: readonly LogRow[];
  readonly onUndo: (row: LogRow) => void;
  readonly onClear: () => void;
  /** Transaction ids whose undo is running. */
  readonly pending: ReadonlySet<string>;
}

/** The bookings of this session, newest first, each with Undo. */
export function SessionLog({ rows, onUndo, onClear, pending }: SessionLogProps) {
  return (
    <section aria-labelledby="scan-log-title" className="grid gap-2" data-testid="scan-log">
      <div className="flex items-center justify-between gap-2">
        <h2 id="scan-log-title" className="text-base font-semibold">
          Session log
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          tabIndex={-1}
          disabled={rows.length === 0}
          onClick={onClear}
        >
          Clear log
        </Button>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing booked in this session yet.</p>
      ) : (
        <ol className="grid gap-1">
          {rows.map((row) => (
            <li
              key={row.id}
              data-undone={row.undone ? "true" : undefined}
              className="flex items-center gap-2 rounded-md border px-2 py-1 text-sm"
            >
              <div
                className={cn("min-w-0 flex-1", row.undone && "text-muted-foreground line-through")}
              >
                <span className="text-muted-foreground tabular-nums">{time(row.at)}</span>{" "}
                <span className="font-medium">{modeLabel(row.mode)}</span>{" "}
                <span>{row.productName}</span>
                <span className="block text-xs text-muted-foreground">
                  {row.amount}
                  {row.location ? ` · ${row.location}` : ""}
                  {row.undone ? " · undone" : ""}
                </span>
              </div>
              {row.undone || row.transactionId === "" ? null : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  tabIndex={-1}
                  disabled={pending.has(row.transactionId)}
                  aria-label={`Undo ${modeLabel(row.mode)} ${row.productName}`}
                  onClick={() => onUndo(row)}
                >
                  Undo
                </Button>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

"use client";

// Owner WP: P4-09
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface ChartDataTable {
  columns: readonly string[];
  rows: readonly (readonly string[])[];
}

export interface ChartFrameProps {
  /** Accessible name of the chart (canvas `aria-label`, caption of the screen-reader table). */
  label: string;
  /** CSS height of the chart area; default 300 px. */
  height?: number | string;
  className?: string;
  /** The chart's data as a table, rendered for screen readers only (canvas content is invisible to them). */
  table: ChartDataTable;
  /** Shown instead of the chart when there is nothing to plot. */
  empty?: ReactNode;
  children: ReactNode;
}

/** Sized container + screen-reader data table shared by every chart wrapper. */
export function ChartFrame({
  label,
  height = 300,
  className,
  table,
  empty,
  children,
}: ChartFrameProps) {
  if (table.rows.length === 0 && empty !== undefined) {
    return <div className={cn("text-sm text-muted-foreground", className)}>{empty}</div>;
  }
  return (
    <figure data-slot="chart" className={cn("relative w-full", className)}>
      <div style={{ height }} className="relative w-full">
        {children}
      </div>
      <table className="sr-only">
        <caption>{label}</caption>
        <thead>
          <tr>
            {table.columns.map((c) => (
              <th key={c} scope="col">
                {c || "Label"}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

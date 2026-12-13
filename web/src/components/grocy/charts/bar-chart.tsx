"use client";

// Owner WP: P4-09
import { useMemo, type ReactNode } from "react";
import { Bar } from "react-chartjs-2";

import { ChartFrame } from "./chart-frame";
import { buildBarChart, type BarChartInput } from "./config";
import { registerCharts } from "./register";
import { useChartTheme } from "./use-chart-theme";

registerCharts();

export interface BarChartProps extends Omit<BarChartInput, "theme"> {
  /** Accessible name of the chart. */
  label: string;
  height?: number | string;
  className?: string;
  /** Shown instead of the chart when there are no labels. */
  empty?: ReactNode;
}

/** Bar chart over categories; one series gets one colour per bar, several get a legend. */
export function BarChart({ label, height, className, empty, ...input }: BarChartProps) {
  const theme = useChartTheme();
  const { labels, series, formatValue, horizontal, stacked, legend } = input;
  const config = useMemo(
    () => buildBarChart({ labels, series, formatValue, horizontal, stacked, legend, theme }),
    [labels, series, formatValue, horizontal, stacked, legend, theme],
  );
  const table = useMemo(() => {
    const fy = formatValue ?? String;
    return {
      columns: ["", ...series.map((s) => s.label)],
      rows: labels.map((l, i) => [
        l,
        ...series.map((s) => (s.values[i] == null ? "" : fy(s.values[i]!))),
      ]),
    };
  }, [labels, series, formatValue]);

  return (
    <ChartFrame label={label} height={height} className={className} table={table} empty={empty}>
      <Bar data={config.data} options={config.options} role="img" aria-label={label} />
    </ChartFrame>
  );
}

"use client";

// Owner WP: P4-09
import { useMemo, type ReactNode } from "react";
import { Line } from "react-chartjs-2";

import { ChartFrame } from "./chart-frame";
import { buildLineChart, defaultFormatX, TRENDLINE_LABEL, type LineChartInput } from "./config";
import { registerCharts } from "./register";
import { useChartTheme } from "./use-chart-theme";

registerCharts();

export interface LineChartProps extends Omit<LineChartInput, "theme"> {
  /** Accessible name, e.g. "Price history". */
  label: string;
  height?: number | string;
  className?: string;
  /** Shown instead of the chart when no series has a point. */
  empty?: ReactNode;
}

/**
 * Line chart over dates (or numbers) with an optional linear trendline across all series
 * (legacy product card price history).
 */
export function LineChart({ label, height, className, empty, ...input }: LineChartProps) {
  const theme = useChartTheme();
  const { series, trendline, formatValue, formatX, beginAtZero } = input;
  const config = useMemo(
    () => buildLineChart({ series, trendline, formatValue, formatX, beginAtZero, theme }),
    [series, trendline, formatValue, formatX, beginAtZero, theme],
  );
  const table = useMemo(() => {
    const fx = formatX ?? defaultFormatX;
    const fy = formatValue ?? String;
    return {
      columns: ["Series", "Date", "Value"],
      rows: config.data.datasets
        .filter((d) => !(trendline && d.label === TRENDLINE_LABEL))
        .flatMap((d) => d.data.map((p) => [d.label ?? "", fx(p.x), p.y === null ? "" : fy(p.y)])),
    };
  }, [config, trendline, formatX, formatValue]);

  return (
    <ChartFrame label={label} height={height} className={className} table={table} empty={empty}>
      <Line data={config.data} options={config.options} role="img" aria-label={label} />
    </ChartFrame>
  );
}

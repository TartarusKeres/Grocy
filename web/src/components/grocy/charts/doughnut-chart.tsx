"use client";

// Owner WP: P4-09
import ChartDataLabels from "chartjs-plugin-datalabels";
import { useMemo, type ReactNode } from "react";
import { Doughnut } from "react-chartjs-2";

import { ChartFrame } from "./chart-frame";
import { buildDoughnutChart, formatPercent, type DoughnutChartInput } from "./config";
import { registerCharts } from "./register";
import { useChartTheme } from "./use-chart-theme";

registerCharts();

const PLUGINS = [ChartDataLabels];

export interface DoughnutChartProps extends Omit<DoughnutChartInput, "theme"> {
  /** Accessible name of the chart. */
  label: string;
  height?: number | string;
  className?: string;
  /** Shown instead of the chart when there are no slices. */
  empty?: ReactNode;
}

/**
 * Doughnut with "<label> <percent>" slice labels and optional centre text
 * (legacy spendings report: total + "Total").
 */
export function DoughnutChart({ label, height, className, empty, ...input }: DoughnutChartProps) {
  const theme = useChartTheme();
  const { slices, formatValue, sliceLabels, center, legend } = input;
  const config = useMemo(
    () => buildDoughnutChart({ slices, formatValue, sliceLabels, center, legend, theme }),
    [slices, formatValue, sliceLabels, center, legend, theme],
  );
  const table = useMemo(() => {
    const fy = formatValue ?? String;
    const total = slices.reduce((sum, s) => sum + s.value, 0);
    return {
      columns: ["", "Value", "Share"],
      rows: slices.map((s) => [s.label, fy(s.value), formatPercent(s.value, total)]),
    };
  }, [slices, formatValue]);

  return (
    <ChartFrame label={label} height={height} className={className} table={table} empty={empty}>
      <Doughnut
        data={config.data}
        options={config.options}
        plugins={PLUGINS}
        role="img"
        aria-label={label}
      />
    </ChartFrame>
  );
}

// Owner WP: P4-09
/**
 * Pure Chart.js configuration builders behind the chart components (unit-tested without a canvas).
 * Ports the legacy charts: the product card price history (line + hidden trendline dataset,
 * `productcard.js`) and the spendings report (doughnut with "%l %p" labels and the total in the
 * centre, `stockreportspendings.js`), on Chart.js 4.
 */
import type { ChartData, ChartOptions, TooltipItem } from "chart.js";
import type { Context as DataLabelsContext } from "chartjs-plugin-datalabels";

import { formatDate, parseLocalDateTime } from "@/lib/format";

import { categoricalColors, seriesColor } from "./palette";
import type { ChartTheme } from "./theme";

export type ValueFormatter = (value: number) => string;

const plain: ValueFormatter = (value) => String(value);

/** Label of the hidden dataset that carries the trendline (hidden from legend and tooltips). */
export const TRENDLINE_LABEL = "Trendline";

/* ------------------------------------------------------------------ line */

export interface LinePoint {
  /** `Date`, epoch milliseconds or a legacy `YYYY-MM-DD[ HH:mm:ss]` string. */
  x: Date | number | string;
  y: number | null;
}

export interface LineSeries {
  label: string;
  points: readonly LinePoint[];
  color?: string;
}

export interface LineChartInput {
  series: readonly LineSeries[];
  /** Adds a linear trendline over the points of every series (legacy price history). */
  trendline?: boolean;
  formatValue?: ValueFormatter;
  /** Tick / tooltip label of an x value (epoch ms); default `YYYY-MM-DD`. */
  formatX?: (ms: number) => string;
  /** Default `true` (legacy `beginAtZero`). */
  beginAtZero?: boolean;
  theme: ChartTheme;
}

export interface XYPoint {
  x: number;
  y: number | null;
}

export type GrocyLineDataset = ChartData<"line", XYPoint[]>["datasets"][number] & {
  alwaysShowTrendline?: boolean;
  trendlineLinear?: Record<string, unknown>;
};

/** Epoch ms of a point's x, or `null` when it cannot be parsed. */
export function toEpoch(x: LinePoint["x"]): number | null {
  if (typeof x === "number") return Number.isFinite(x) ? x : null;
  if (x instanceof Date) return Number.isNaN(x.getTime()) ? null : x.getTime();
  return parseLocalDateTime(x)?.getTime() ?? null;
}

function toXY(points: readonly LinePoint[]): XYPoint[] {
  return points
    .flatMap((p) => {
      const x = toEpoch(p.x);
      return x === null ? [] : [{ x, y: p.y }];
    })
    .sort((a, b) => a.x - b.x);
}

/** `YYYY-MM-DD` of an epoch-ms x value (local time). */
export const defaultFormatX = (ms: number): string => formatDate(new Date(ms));

export function buildLineChart(input: LineChartInput): {
  data: { datasets: GrocyLineDataset[] };
  options: ChartOptions<"line">;
} {
  const { theme } = input;
  const formatValue = input.formatValue ?? plain;
  const formatX = input.formatX ?? defaultFormatX;

  const datasets: GrocyLineDataset[] = input.series.map((series, i) => {
    const color = series.color ?? seriesColor(i, theme.dark);
    return {
      label: series.label,
      data: toXY(series.points),
      fill: false,
      borderColor: color,
      backgroundColor: color,
      pointBackgroundColor: color,
      pointBorderColor: color,
      pointHoverBackgroundColor: color,
    };
  });

  if (input.trendline) {
    const all = toXY(input.series.flatMap((s) => s.points)).filter((p) => p.y !== null);
    if (all.length > 1) {
      datasets.push({
        label: TRENDLINE_LABEL,
        data: all,
        fill: false,
        hidden: true,
        alwaysShowTrendline: true,
        trendlineLinear: {
          colorMin: theme.trendline,
          colorMax: theme.trendline,
          lineStyle: "dotted",
          width: 3,
          accessibility: { description: "Includes a linear trendline over all values." },
        },
      });
    }
  }

  const isTrendline = (label: string | undefined) =>
    input.trendline === true && label === TRENDLINE_LABEL;

  return {
    data: { datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      color: theme.text,
      interaction: { mode: "nearest", intersect: false },
      scales: {
        x: {
          type: "linear",
          ticks: {
            color: theme.muted,
            autoSkip: true,
            maxRotation: 0,
            callback: (value) => formatX(Number(value)),
          },
          grid: { color: theme.grid },
        },
        y: {
          beginAtZero: input.beginAtZero ?? true,
          ticks: { color: theme.muted, callback: (value) => formatValue(Number(value)) },
          grid: { color: theme.grid },
        },
      },
      plugins: {
        legend: {
          display: true,
          labels: { color: theme.text, filter: (item) => !isTrendline(item.text) },
        },
        tooltip: {
          filter: (item) => !isTrendline(item.dataset.label),
          callbacks: {
            title: (items) => (items[0] ? formatX(items[0].parsed.x ?? 0) : ""),
            label: (item: TooltipItem<"line">) => {
              const label = item.dataset.label ? `${item.dataset.label}: ` : "";
              return label + formatValue(item.parsed.y ?? 0);
            },
          },
        },
      },
    },
  };
}

/* ------------------------------------------------------------------- bar */

export interface BarSeries {
  label: string;
  values: readonly (number | null)[];
  color?: string;
}

export interface BarChartInput {
  labels: readonly string[];
  series: readonly BarSeries[];
  formatValue?: ValueFormatter;
  horizontal?: boolean;
  stacked?: boolean;
  /** Default: shown when there is more than one series. */
  legend?: boolean;
  theme: ChartTheme;
}

export function buildBarChart(input: BarChartInput): {
  data: ChartData<"bar", (number | null)[], string>;
  options: ChartOptions<"bar">;
} {
  const { theme } = input;
  const formatValue = input.formatValue ?? plain;
  const single = input.series.length === 1;
  const palette = categoricalColors(input.labels.length);
  const valueAxis = input.horizontal ? "x" : "y";
  const categoryAxis = input.horizontal ? "y" : "x";

  return {
    data: {
      labels: [...input.labels],
      datasets: input.series.map((series, i) => {
        // A single uncoloured series gets one colour per bar, like a categorical chart.
        const color = series.color ?? (single ? palette : seriesColor(i, theme.dark));
        return {
          label: series.label,
          data: [...series.values],
          backgroundColor: color,
          borderColor: color,
        };
      }),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: categoryAxis,
      color: theme.text,
      scales: {
        [categoryAxis]: {
          stacked: input.stacked ?? false,
          ticks: { color: theme.muted },
          grid: { color: theme.grid },
        },
        [valueAxis]: {
          stacked: input.stacked ?? false,
          beginAtZero: true,
          ticks: {
            color: theme.muted,
            callback: (value: string | number) => formatValue(Number(value)),
          },
          grid: { color: theme.grid },
        },
      },
      plugins: {
        legend: { display: input.legend ?? !single, labels: { color: theme.text } },
        tooltip: {
          callbacks: {
            label: (item: TooltipItem<"bar">) => {
              const value = input.horizontal ? item.parsed.x : item.parsed.y;
              const label = single ? "" : `${item.dataset.label ?? ""}: `;
              return label + formatValue(value ?? 0);
            },
          },
        },
      },
    },
  };
}

/* -------------------------------------------------------------- doughnut */

export interface DoughnutSlice {
  label: string;
  value: number;
  color?: string;
}

export interface DoughnutChartInput {
  slices: readonly DoughnutSlice[];
  formatValue?: ValueFormatter;
  /** Label every slice with "<label> <percent>" (legacy outlabels "%l %p"); default `true`. */
  sliceLabels?: boolean;
  /** Centre text, e.g. `{ value: "€ 123.00", caption: "Total" }` (legacy doughnutlabel). */
  center?: { value?: string; caption?: string };
  legend?: boolean;
  theme: ChartTheme;
}

/** Share of `value` in `total` as "12.5%" (one decimal, trailing ".0" dropped). */
export function formatPercent(value: number, total: number): string {
  if (total <= 0) return "0%";
  const percent = Math.round((value / total) * 1000) / 10;
  return `${percent}%`;
}

export function buildDoughnutChart(input: DoughnutChartInput): {
  data: ChartData<"doughnut", number[], string>;
  options: ChartOptions<"doughnut">;
} {
  const { theme } = input;
  const formatValue = input.formatValue ?? plain;
  const palette = categoricalColors(input.slices.length);
  const values = input.slices.map((s) => s.value);
  const total = values.reduce((sum, v) => sum + (Number.isFinite(v) ? v : 0), 0);
  const sliceLabels = input.sliceLabels ?? true;

  return {
    data: {
      labels: input.slices.map((s) => s.label),
      datasets: [
        {
          data: values,
          backgroundColor: input.slices.map((s, i) => s.color ?? palette[i]!),
          borderColor: theme.surface,
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      color: theme.text,
      layout: { padding: sliceLabels ? 24 : 0 },
      plugins: {
        legend: { display: input.legend ?? false, labels: { color: theme.text } },
        tooltip: {
          callbacks: {
            label: (item: TooltipItem<"doughnut">) =>
              `${item.label}: ${formatValue(item.parsed)} (${formatPercent(item.parsed, total)})`,
          },
        },
        datalabels: sliceLabels
          ? {
              display: (ctx: DataLabelsContext) => (values[ctx.dataIndex] ?? 0) > 0,
              formatter: (value: number, ctx: DataLabelsContext) =>
                `${input.slices[ctx.dataIndex]?.label ?? ""} ${formatPercent(value, total)}`,
              anchor: "end",
              align: "end",
              offset: 4,
              clamp: true,
              clip: false,
              color: "#ffffff",
              backgroundColor: "#343a40",
              borderRadius: 4,
              padding: { top: 2, bottom: 2, left: 6, right: 6 },
              font: { size: 12 },
            }
          : { display: false },
        grocyCenterText: input.center
          ? { ...input.center, color: theme.text, captionColor: theme.muted }
          : false,
      },
    },
  };
}

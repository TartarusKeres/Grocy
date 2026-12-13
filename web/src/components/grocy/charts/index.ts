// Owner WP: P4-09
/**
 * Chart primitives (Chart.js 4 + react-chartjs-2), theme aware (follow the `dark` class on
 * `<html>`). Pass formatters from `@/lib/format` (e.g. `formatCurrency`) for values.
 */
export { BarChart, type BarChartProps } from "./bar-chart";
export { DoughnutChart, type DoughnutChartProps } from "./doughnut-chart";
export { LineChart, type LineChartProps } from "./line-chart";
export type { BarSeries, DoughnutSlice, LinePoint, LineSeries, ValueFormatter } from "./config";
export { categoricalColors, PAIRED_12, seriesColor } from "./palette";
export { type ChartTheme } from "./theme";
export { useChartTheme } from "./use-chart-theme";

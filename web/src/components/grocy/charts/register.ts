// Owner WP: P4-09
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  DoughnutController,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import trendline from "chartjs-plugin-trendline";

import { centerTextPlugin } from "./center-text-plugin";

let registered = false;

/**
 * Registers the Chart.js pieces the wrappers use (tree-shaken, once). `chartjs-plugin-datalabels`
 * is not registered globally: the doughnut passes it per chart, so other charts get no labels.
 */
export function registerCharts(): void {
  if (registered) return;
  Chart.register(
    ArcElement,
    BarController,
    BarElement,
    CategoryScale,
    DoughnutController,
    Legend,
    LinearScale,
    LineController,
    LineElement,
    PointElement,
    Tooltip,
    trendline,
    centerTextPlugin,
  );
  registered = true;
}

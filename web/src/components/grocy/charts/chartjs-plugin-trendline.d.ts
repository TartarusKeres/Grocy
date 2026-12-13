// Owner WP: P4-09
// chartjs-plugin-trendline ships no type declarations.
declare module "chartjs-plugin-trendline" {
  import type { Plugin } from "chart.js";

  const pluginTrendlineLinear: Plugin;
  // Describes the package's own default export.
  // eslint-disable-next-line import/no-default-export
  export default pluginTrendlineLinear;
}

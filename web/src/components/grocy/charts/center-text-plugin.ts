// Owner WP: P4-09
import type { ChartType, Plugin } from "chart.js";

/** Text drawn in the hole of a doughnut (port of chartjs-plugin-doughnutlabel's use in legacy). */
export interface CenterTextOptions {
  /** Big bold first line (legacy: the formatted total). */
  value?: string;
  /** Smaller second line (legacy: "Total"). */
  caption?: string;
  color?: string;
  captionColor?: string;
}

declare module "chart.js" {
  // The type parameter must match Chart.js's declaration for the interfaces to merge.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface PluginOptionsByType<TType extends ChartType> {
    grocyCenterText?: CenterTextOptions | false;
  }
}

export const centerTextPlugin: Plugin<"doughnut", CenterTextOptions> = {
  id: "grocyCenterText",
  afterDraw(chart, _args, options) {
    if (!options.value && !options.caption) return;
    const meta = chart.getDatasetMeta(0);
    const arc = meta.data[0] as unknown as { x: number; y: number } | undefined;
    if (!arc) return;
    const { ctx } = chart;
    const family = getComputedStyle(chart.canvas).fontFamily || "sans-serif";
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const offset = options.value && options.caption ? 14 : 0;
    if (options.value) {
      ctx.font = `bold 24px ${family}`;
      ctx.fillStyle = options.color ?? "#000";
      ctx.fillText(options.value, arc.x, arc.y - offset);
    }
    if (options.caption) {
      ctx.font = `14px ${family}`;
      ctx.fillStyle = options.captionColor ?? options.color ?? "#000";
      ctx.fillText(options.caption, arc.x, arc.y + offset);
    }
    ctx.restore();
  },
};

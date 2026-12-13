// Owner WP: P4-09
/**
 * Colour palettes for the chart wrappers.
 *
 * Legacy colours its doughnut slices with ColorBrewer "Paired12" (chartjs-plugin-colorschemes,
 * `stockreportspendings.js`) and its price-history series with `HSL(129 * index, 100%, 50%)`
 * (`productcard.js`). The categorical palette is kept; the series hues keep the legacy golden-angle
 * stepping but use a lightness that stays readable on both themes.
 */

/** ColorBrewer Paired12, the palette legacy uses for doughnut slices. */
export const PAIRED_12 = [
  "#a6cee3",
  "#1f78b4",
  "#b2df8a",
  "#33a02c",
  "#fb9a99",
  "#e31a1c",
  "#fdbf6f",
  "#ff7f00",
  "#cab2d6",
  "#6a3d9a",
  "#ffff99",
  "#b15928",
] as const;

/** `count` slice colours, restarting the palette every 12 like legacy. */
export function categoricalColors(count: number): string[] {
  return Array.from({ length: Math.max(0, count) }, (_, i) => PAIRED_12[i % PAIRED_12.length]!);
}

/** Colour of the `index`-th line series (legacy hue stepping, theme-aware lightness). */
export function seriesColor(index: number, dark = false): string {
  const hue = (129 * index) % 360;
  return `hsl(${hue}, 70%, ${dark ? 60 : 40}%)`;
}

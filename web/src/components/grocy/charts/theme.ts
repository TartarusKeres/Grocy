// Owner WP: P4-09
/** Chart colours resolved from the design tokens in `globals.css` (light and `.dark`). */
export interface ChartTheme {
  dark: boolean;
  /** Axis labels, legend text. */
  text: string;
  /** Secondary text (tick labels, centre caption). */
  muted: string;
  /** Grid lines and slice borders. */
  grid: string;
  /** Card background (slice separators, label boxes). */
  surface: string;
  /** Neutral trendline colour. */
  trendline: string;
}

export const LIGHT_CHART_THEME: ChartTheme = {
  dark: false,
  text: "#212529",
  muted: "#6c757d",
  grid: "rgba(0, 0, 0, 0.1)",
  surface: "#ffffff",
  trendline: "rgba(0, 0, 0, 0.3)",
};

export const DARK_CHART_THEME: ChartTheme = {
  dark: true,
  text: "#e9ecef",
  muted: "#adb5bd",
  grid: "rgba(255, 255, 255, 0.12)",
  surface: "#212529",
  trendline: "rgba(255, 255, 255, 0.4)",
};

function cssVar(style: CSSStyleDeclaration, name: string): string | null {
  const value = style.getPropertyValue(name).trim();
  return value === "" ? null : value;
}

/**
 * Reads the current theme from `<html>`: the `dark` class picks the base palette, the shadcn
 * tokens (`--foreground`, `--muted-foreground`, `--border`, `--card`) override it when present.
 */
export function readChartTheme(
  root: HTMLElement | null = globalThis.document?.documentElement ?? null,
): ChartTheme {
  if (!root) return LIGHT_CHART_THEME;
  const dark = root.classList.contains("dark");
  const base = dark ? DARK_CHART_THEME : LIGHT_CHART_THEME;
  const style = getComputedStyle(root);
  return {
    ...base,
    text: cssVar(style, "--foreground") ?? base.text,
    muted: cssVar(style, "--muted-foreground") ?? base.muted,
    grid: cssVar(style, "--border") ?? base.grid,
    surface: cssVar(style, "--card") ?? base.surface,
  };
}

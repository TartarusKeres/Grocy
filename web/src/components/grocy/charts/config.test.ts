import { describe, expect, it } from "vitest";

import {
  buildBarChart,
  buildDoughnutChart,
  buildLineChart,
  formatPercent,
  toEpoch,
  TRENDLINE_LABEL,
} from "./config";
import { categoricalColors, PAIRED_12, seriesColor } from "./palette";
import { DARK_CHART_THEME, LIGHT_CHART_THEME } from "./theme";

const theme = LIGHT_CHART_THEME;

describe("palette", () => {
  it("restarts Paired12 every 12 slices like legacy", () => {
    const colors = categoricalColors(14);
    expect(colors[0]).toBe(PAIRED_12[0]);
    expect(colors[12]).toBe(PAIRED_12[0]);
    expect(colors[13]).toBe(PAIRED_12[1]);
  });

  it("steps series hues by 129 degrees", () => {
    expect(seriesColor(0)).toBe("hsl(0, 70%, 40%)");
    expect(seriesColor(1, true)).toBe("hsl(129, 70%, 60%)");
    expect(seriesColor(3)).toBe("hsl(27, 70%, 40%)");
  });
});

describe("toEpoch", () => {
  it("accepts dates, numbers and legacy strings", () => {
    expect(toEpoch(Date.UTC(2024, 0, 2))).toBe(Date.UTC(2024, 0, 2));
    expect(toEpoch(new Date(Date.UTC(2024, 0, 2)))).toBe(Date.UTC(2024, 0, 2));
    expect(toEpoch("2024-01-02")).toBe(Date.UTC(2024, 0, 2)); // tests run in UTC
    expect(toEpoch("nope")).toBeNull();
  });
});

describe("buildLineChart", () => {
  const series = [
    {
      label: "Shop A",
      points: [
        { x: "2024-01-03", y: 2 },
        { x: "2024-01-01", y: 1 },
      ],
    },
    {
      label: "Unknown store",
      points: [
        { x: "2024-01-02", y: 1.5 },
        { x: "bad", y: 9 },
      ],
    },
  ];

  it("sorts points by date and drops unparsable ones", () => {
    const { data } = buildLineChart({ series, theme });
    expect(data.datasets.map((d) => d.data.map((p) => p.y))).toEqual([[1, 2], [1.5]]);
  });

  it("adds a hidden, always-drawn trendline over all points", () => {
    const { data, options } = buildLineChart({ series, trendline: true, theme });
    const trend = data.datasets[2]!;
    expect(trend.label).toBe(TRENDLINE_LABEL);
    expect(trend.hidden).toBe(true);
    expect(trend.alwaysShowTrendline).toBe(true);
    expect(trend.data.map((p) => p.y)).toEqual([1, 1.5, 2]);
    expect(trend.trendlineLinear).toMatchObject({
      lineStyle: "dotted",
      width: 3,
      colorMin: theme.trendline,
    });

    const filter = options.plugins!.legend!.labels!.filter!;
    expect(filter({ text: TRENDLINE_LABEL } as never, {} as never)).toBe(false);
    expect(filter({ text: "Shop A" } as never, {} as never)).toBe(true);
  });

  it("formats ticks with the given formatters", () => {
    const { options } = buildLineChart({ series, theme, formatValue: (v) => `$${v.toFixed(2)}` });
    const y = options.scales!.y!.ticks!.callback as (v: number) => string;
    const x = options.scales!.x!.ticks!.callback as (v: number) => string;
    expect(y.call({} as never, 1.5)).toBe("$1.50");
    expect(x.call({} as never, Date.UTC(2024, 0, 2))).toBe("2024-01-02");
    expect((options.scales!.y as { beginAtZero?: boolean }).beginAtZero).toBe(true);
  });

  it("follows the theme", () => {
    const { data, options } = buildLineChart({ series, theme: DARK_CHART_THEME });
    expect(data.datasets[0]!.borderColor).toBe(seriesColor(0, true));
    expect(options.scales!.x!.grid!.color).toBe(DARK_CHART_THEME.grid);
  });
});

describe("buildBarChart", () => {
  it("colours a single series per bar and hides the legend", () => {
    const { data, options } = buildBarChart({
      labels: ["a", "b"],
      series: [{ label: "S", values: [1, 2] }],
      theme,
    });
    expect(data.datasets[0]!.backgroundColor).toEqual(categoricalColors(2));
    expect(options.plugins!.legend!.display).toBe(false);
  });

  it("swaps axes when horizontal", () => {
    const { options } = buildBarChart({
      labels: ["a"],
      series: [
        { label: "S", values: [1] },
        { label: "T", values: [2] },
      ],
      horizontal: true,
      stacked: true,
      theme,
    });
    expect(options.indexAxis).toBe("y");
    expect((options.scales!.x as { beginAtZero?: boolean }).beginAtZero).toBe(true);
    expect(options.scales!.y!.stacked).toBe(true);
    expect(options.plugins!.legend!.display).toBe(true);
  });
});

describe("buildDoughnutChart", () => {
  const slices = [
    { label: "Dairy", value: 30 },
    { label: "Fruit", value: 10 },
    { label: "None", value: 0 },
  ];

  it("labels slices with label and share, and sets the centre text", () => {
    const { data, options } = buildDoughnutChart({
      slices,
      center: { value: "$40.00", caption: "Total" },
      theme,
    });
    expect(data.datasets[0]!.backgroundColor).toEqual(PAIRED_12.slice(0, 3));
    const labels = options.plugins!.datalabels as {
      formatter: (v: number, ctx: { dataIndex: number }) => string;
      display: (ctx: { dataIndex: number }) => boolean;
    };
    expect(labels.formatter(30, { dataIndex: 0 })).toBe("Dairy 75%");
    expect(labels.display({ dataIndex: 2 })).toBe(false);
    expect(options.plugins!.grocyCenterText).toMatchObject({ value: "$40.00", caption: "Total" });
  });

  it("can turn slice labels and centre text off", () => {
    const { options } = buildDoughnutChart({ slices, sliceLabels: false, theme });
    expect(options.plugins!.datalabels).toEqual({ display: false });
    expect(options.plugins!.grocyCenterText).toBe(false);
  });

  it("formats percentages with at most one decimal", () => {
    expect(formatPercent(1, 3)).toBe("33.3%");
    expect(formatPercent(1, 0)).toBe("0%");
  });
});

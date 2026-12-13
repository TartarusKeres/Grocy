import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

// jsdom has no canvas: replace the react-chartjs-2 components with a stub that exposes the config.
vi.mock("react-chartjs-2", () => {
  const stub = (type: string) => {
    function ChartStub({
      data,
      "aria-label": label,
    }: {
      data: { datasets: unknown[] };
      "aria-label": string;
    }) {
      return (
        <canvas
          role="img"
          aria-label={label}
          data-type={type}
          data-datasets={data.datasets.length}
        />
      );
    }
    return ChartStub;
  };
  return { Line: stub("line"), Bar: stub("bar"), Doughnut: stub("doughnut") };
});

const { BarChart, DoughnutChart, LineChart } = await import("./index");

afterEach(cleanup);

describe("chart components", () => {
  it("renders a line chart with a screen-reader table and no trendline row", () => {
    render(
      <LineChart
        label="Price history"
        trendline
        formatValue={(v) => `$${v}`}
        series={[
          {
            label: "Shop",
            points: [
              { x: "2024-01-01", y: 1 },
              { x: "2024-01-02", y: 2 },
            ],
          },
        ]}
      />,
    );
    const canvas = screen.getByRole("img", { name: "Price history" });
    expect(canvas.getAttribute("data-datasets")).toBe("2");
    const table = screen.getByRole("table", { name: "Price history" });
    expect(table.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(table.textContent).toContain("2024-01-02");
    expect(table.textContent).toContain("$2");
  });

  it("shows the empty fallback instead of an empty chart", () => {
    render(<LineChart label="Price history" series={[]} empty="No price history available" />);
    expect(screen.getByText("No price history available")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("renders bar and doughnut charts", () => {
    render(
      <>
        <BarChart label="Bars" labels={["a", "b"]} series={[{ label: "S", values: [1, null] }]} />
        <DoughnutChart
          label="Spendings"
          slices={[
            { label: "Dairy", value: 3 },
            { label: "Fruit", value: 1 },
          ]}
        />
      </>,
    );
    expect(screen.getByRole("img", { name: "Bars" }).getAttribute("data-type")).toBe("bar");
    const doughnut = screen.getByRole("table", { name: "Spendings" });
    expect(doughnut.textContent).toContain("75%");
  });
});

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ChangelogList, type ChangelogEntry } from "./changelog";

afterEach(cleanup);

const items: ChangelogEntry[] = Array.from({ length: 7 }, (_, i) => {
  const number = 70 - i;
  return {
    version: `4.${number}.0`,
    release_date: "2026-09-04",
    release_number: number,
    body: `### Stock\n\n- Fix number ${number} <b>raw</b>`,
  };
});

describe("ChangelogList", () => {
  it("opens the newest 5 releases and renders Markdown", () => {
    const { container } = render(
      <ChangelogList items={items} newestReleaseNumber={70} now={new Date(2026, 9, 4)} />,
    );
    const cards = [...container.querySelectorAll("details")];
    expect(cards.map((card) => card.open)).toEqual([true, true, true, true, true, false, false]);
    expect(screen.getAllByRole("heading", { name: "Stock" })).toHaveLength(7);
    expect(screen.getByText(/Fix number 70/)).toBeTruthy();
    expect(container.querySelector("b")).toBeNull();
    expect(screen.getAllByText("a month ago")).toHaveLength(7);
  });
});

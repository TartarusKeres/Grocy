// Owner WP: P4-12
import { describe, expect, it } from "vitest";

import type { ChoreDetails } from "./api";
import { choreCardView, nl2br } from "./view";

const now = new Date(2026, 0, 15, 12, 0, 0);

function details(overrides: Partial<ChoreDetails> = {}): ChoreDetails {
  return {
    chore: { id: 7, name: "Vacuum", description: "Living room\nand hall", track_date_only: 0 },
    last_tracked: "2025-12-21 12:00:00",
    tracked_count: 2,
    last_done_by: { id: 3, display_name: "Jane Doe" },
    next_estimated_execution_time: "2026-01-20 12:00:00",
    next_execution_assigned_user: null,
    average_execution_frequency_hours: 360,
    ...overrides,
  };
}

describe("nl2br", () => {
  it("ports the legacy helper", () => {
    expect(nl2br(null)).toBe("");
    expect(nl2br("a\nb\r\nc")).toBe("a<br>\nb<br>\r\nc");
    expect(nl2br("<p>x</p>\ny")).toBe("<p>x</p><br>\ny");
  });
});

describe("choreCardView", () => {
  it("shows a tracked chore like legacy", () => {
    expect(choreCardView(details(), now)).toEqual({
      name: "Vacuum",
      descriptionHtml: "Living room<br>\nand hall",
      trackedCount: "2",
      averageFrequency: "15 days",
      lastTracked: "2025-12-21 12:00:00",
      lastTrackedRelative: "25 days ago",
      lastDoneBy: "Jane Doe",
      editHref: "/chore/7",
      journalHref: "/choresjournal?chore=7",
    });
  });

  it("falls back for a never tracked chore", () => {
    const view = choreCardView(
      details({
        chore: { id: 2, name: "Plants", description: null },
        last_tracked: null,
        tracked_count: 0,
        last_done_by: null,
        average_execution_frequency_hours: null,
      }),
      now,
    );
    expect(view).toMatchObject({
      descriptionHtml: "",
      trackedCount: "0",
      averageFrequency: "Unknown",
      lastTracked: "never",
      lastTrackedRelative: "",
      lastDoneBy: "Unknown",
    });
  });

  it("cuts the date for date-only chores and says Today", () => {
    const view = choreCardView(
      details({
        chore: { id: 1, name: "Dishes", track_date_only: "1" },
        last_tracked: "2026-01-15 00:00:00",
      }),
      now,
    );
    expect(view.lastTracked).toBe("2026-01-15");
    expect(view.lastTrackedRelative).toBe("Today");
  });
});

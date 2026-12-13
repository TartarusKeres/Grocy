// Owner WP: P4-12
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { QueryProvider } from "@/client/api";
import { TooltipProvider } from "@/components/ui/tooltip";

import type { ChoreDetails } from "./api";
import { ChoreCard, ChoreCardDialog } from "./chore-card";

const apiMock = vi.hoisted(() => ({
  fetchChoreDetails: vi.fn<(id: number) => Promise<unknown>>(),
}));
vi.mock("./api", () => apiMock);

const shellMock = vi.hoisted(() => ({ value: null as unknown }));
vi.mock("@/components/providers/shell", () => ({ useOptionalShell: () => shellMock.value }));

const now = () => new Date(2026, 0, 15, 12, 0, 0);

const vacuum: ChoreDetails = {
  chore: { id: 7, name: "Vacuum", description: "Living room\nand hall", track_date_only: 0 },
  last_tracked: "2025-12-21 12:00:00",
  tracked_count: 2,
  last_done_by: { id: 3, display_name: "Jane Doe" },
  next_estimated_execution_time: null,
  next_execution_assigned_user: null,
  average_execution_frequency_hours: 360,
};

function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <TooltipProvider>{children}</TooltipProvider>
    </QueryProvider>
  );
}

beforeEach(() => {
  apiMock.fetchChoreDetails.mockReset();
  shellMock.value = null;
});
afterEach(cleanup);

describe("ChoreCard", () => {
  it("starts empty with disabled buttons", () => {
    render(<ChoreCard choreId={null} now={now} />, { wrapper: Providers });
    expect(screen.getByText("Chore overview")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Chore journal" })).toHaveProperty("disabled", true);
    expect(screen.getByRole("button", { name: "Edit chore" })).toHaveProperty("disabled", true);
    expect(apiMock.fetchChoreDetails).not.toHaveBeenCalled();
  });

  it("shows the chore details and links", async () => {
    apiMock.fetchChoreDetails.mockResolvedValue(vacuum);
    render(<ChoreCard choreId={7} now={now} />, { wrapper: Providers });

    await waitFor(() => expect(screen.getByTestId("chore-card-name").textContent).toBe("Vacuum"));
    expect(apiMock.fetchChoreDetails).toHaveBeenCalledWith(7);
    expect(screen.getByTestId("chore-card-tracked-count").textContent).toBe("2");
    expect(screen.getByTestId("chore-card-average-frequency").textContent).toBe("15 days");
    expect(screen.getByTestId("chore-card-last-tracked").textContent).toBe(
      "2025-12-21 12:00:0025 days ago",
    );
    expect(screen.getByTestId("chore-card-last-done-by").textContent).toBe("Jane Doe");
    expect(screen.getByRole("link", { name: "Chore journal" }).getAttribute("href")).toBe(
      "/choresjournal?chore=7",
    );
    expect(screen.getByRole("link", { name: "Edit chore" }).getAttribute("href")).toBe("/chore/7");
  });

  it("hides Last done by when chore assignments are disabled", async () => {
    shellMock.value = { featureFlags: { CHORES_ASSIGNMENTS: false } };
    apiMock.fetchChoreDetails.mockResolvedValue(vacuum);
    render(<ChoreCard choreId={7} now={now} />, { wrapper: Providers });
    await waitFor(() => expect(screen.getByTestId("chore-card-name").textContent).toBe("Vacuum"));
    expect(screen.queryByText("Last done by:")).toBeNull();
  });
});

describe("ChoreCardDialog", () => {
  it("opens for a chore and closes with Close", async () => {
    apiMock.fetchChoreDetails.mockResolvedValue(vacuum);
    const onClose = vi.fn();
    render(<ChoreCardDialog choreId={7} onClose={onClose} now={now} />, { wrapper: Providers });
    const dialog = await screen.findByRole("dialog");
    await waitFor(() =>
      expect(within(dialog).getByTestId("chore-card-name").textContent).toBe("Vacuum"),
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalled();
  });
});

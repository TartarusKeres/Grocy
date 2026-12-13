// Owner WP: P2-12
import { describe, expect, it } from "vitest";

import { setupFixtureDatabase } from "../../../../tests/helpers";

import { getMealPlanPageData, mealPlanFirstDayOfWeek, mealPlanTimespan } from "./page";

const fx = setupFixtureDatabase("edge");

describe("meal plan page queries", () => {
  it("defaults to today ± 6 days and validates the parameters like legacy", () => {
    expect(mealPlanTimespan("2026-01-15")).toEqual({
      start: "2026-01-15",
      days: 6,
      from: "2026-01-09",
      to: "2026-01-21",
    });
    expect(mealPlanTimespan("2026-01-15", { start: "2026-03-01", days: "0" })).toMatchObject({
      from: "2026-03-01",
      to: "2026-03-01",
    });
    expect(mealPlanTimespan("2026-01-15", { start: "nope", days: "x" }).start).toBe("2026-01-15");
    expect(mealPlanTimespan("2026-01-15", { days: "-2" })).toMatchObject({ from: null, to: null });
  });

  it("resolves the first day of the week (-1 = today)", () => {
    const thursday = new Date(2026, 0, 15);
    const s = (c: string, m: string) => ({
      CALENDAR_FIRST_DAY_OF_WEEK: c,
      MEAL_PLAN_FIRST_DAY_OF_WEEK: m,
    });
    expect(mealPlanFirstDayOfWeek(s("", ""), thursday)).toBeNull();
    expect(mealPlanFirstDayOfWeek(s("1", ""), thursday)).toBe(1);
    expect(mealPlanFirstDayOfWeek(s("1", "0"), thursday)).toBe(0);
    expect(mealPlanFirstDayOfWeek(s("1", "-1"), thursday)).toBe(4);
  });

  it("loads the entries, internal recipes and sections of the span", async () => {
    const data = await getMealPlanPageData(fx.context(), { start: "2026-01-15", days: "1" });
    expect(data.events.map((e) => e.id)).toEqual([1, 2, 3, 4, 5]);
    expect(data.events[1]).toMatchObject({ title: expect.any(String), start: "2026-01-15" });
    expect(data.events[3]!.productDetails).not.toBeNull();
    expect(data.weekRecipe?.id).toBe(-12);
    expect(data.internalRecipes.map((r) => r.id).sort((a, b) => a - b)).toEqual([
      -12, -11, -8, -6, -5, -2, 0,
    ]);
    expect(
      data.recipesResolved.map((r) => r.recipe_id).sort((a, b) => Number(a) - Number(b)),
    ).toEqual([-12, -11, -8, -6, -5, -2, 0]);
    expect(data.usedMealplanSections.map((s) => s.id)).toEqual(expect.arrayContaining([1, 2]));
  });
});

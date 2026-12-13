import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { GrocyForm, SubmitButton, useGrocyForm } from "@/components/grocy/form";
import { ConfirmProvider } from "@/components/providers/confirm-dialog";
import { UserSettingsProvider } from "@/components/providers/user-settings";

import { EntityCombobox } from "./entity-combobox";
import {
  filterOptions,
  findPrefillOption,
  optionForText,
  userDisplayName,
  userOptions,
  type PickerOption,
} from "./match";
import { LocationPicker, RecipePicker, ShoppingLocationPicker, UserPicker } from "./pickers";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const locations = [
  { id: 1, name: "Fridge" },
  { id: 2, name: "Pantry" },
  { id: 3, name: "Freezer (Crème)" },
];

describe("match helpers", () => {
  const options: PickerOption[] = locations.map((l) => ({ id: l.id, label: l.name }));

  it("filters accent- and case-insensitively by substring", () => {
    expect(filterOptions(options, "fr").map((o) => o.id)).toEqual([1, 3]);
    expect(filterOptions(options, "CREME").map((o) => o.id)).toEqual([3]);
    expect(filterOptions(options, "")).toHaveLength(3);
  });

  it("resolves typed text only on an exact label", () => {
    expect(optionForText(options, " pantry ")?.id).toBe(2);
    expect(optionForText(options, "pan")).toBeNull();
  });

  it("prefills by name like jQuery :contains (case-sensitive, first match)", () => {
    expect(findPrefillOption(options, "Fr")?.id).toBe(1);
    expect(findPrefillOption(options, "fr")).toBeNull();
  });

  it("ports GetUserDisplayName and searches users by username", () => {
    expect(userDisplayName({ username: "u", first_name: "A", last_name: "B" })).toBe("A B");
    expect(userDisplayName({ username: "u", first_name: "", last_name: "B" })).toBe("B");
    expect(userDisplayName({ username: "u", first_name: "A", last_name: null })).toBe("A");
    expect(userDisplayName({ username: "u", first_name: null, last_name: "" })).toBe("u");
    const opts = userOptions([{ id: 7, username: "jdoe", first_name: "Jane", last_name: "Doe" }]);
    expect(filterOptions(opts, "jdo").map((o) => o.id)).toEqual([7]);
    expect(findPrefillOption(opts, "jdoe", true)?.id).toBe(7);
  });
});

describe("EntityCombobox", () => {
  afterEach(cleanup);
  const options: PickerOption[] = locations.map((l) => ({ id: l.id, label: l.name }));

  function Harness({ initial = null }: { initial?: number | null }) {
    const [value, setValue] = useState<number | null>(initial);
    return (
      <>
        <label htmlFor="loc">Location</label>
        <EntityCombobox id="loc" options={options} value={value} onChange={setValue} />
        <output data-testid="value">{String(value)}</output>
        <input aria-label="Next" />
      </>
    );
  }

  it("filters while typing and picks with the keyboard", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const input = screen.getByRole("combobox", { name: "Location" });
    await user.type(input, "fr");
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Fridge",
      "Freezer (Crème)",
    ]);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(screen.getByTestId("value").textContent).toBe("3");
    expect((input as HTMLInputElement).value).toBe("Freezer (Crème)");
    expect(input.getAttribute("aria-expanded")).toBe("false");
  });

  it("picks with the mouse and clears with the clear button", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("combobox"));
    await user.keyboard("{ArrowDown}");
    await user.click(screen.getByRole("option", { name: "Pantry" }));
    expect(screen.getByTestId("value").textContent).toBe("2");
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByTestId("value").textContent).toBe("null");
  });

  it("clears unmatched text on blur and selects an exact match", async () => {
    const user = userEvent.setup();
    render(<Harness initial={1} />);
    const input = screen.getByRole("combobox") as HTMLInputElement;
    await user.clear(input);
    await user.type(input, "nothing");
    await user.click(screen.getByLabelText("Next"));
    expect(screen.getByTestId("value").textContent).toBe("null");
    expect(input.value).toBe("");
    await user.type(input, "pantry");
    await user.keyboard("{Escape}");
    expect(input.value).toBe("");
    await user.type(input, "pantry");
    await user.click(screen.getByLabelText("Next"));
    expect(screen.getByTestId("value").textContent).toBe("2");
  });
});

const schema = z.object({
  location_id: z.number().nullable(),
  shopping_location_id: z.number().nullable(),
  recipe_id: z.number().nullable(),
  user_id: z.number().nullable(),
});
type Values = z.infer<typeof schema>;

function Providers({ children }: { children: ReactNode }) {
  return (
    <UserSettingsProvider initial={{}}>
      <ConfirmProvider>{children}</ConfirmProvider>
    </UserSettingsProvider>
  );
}

function TestForm({
  onSubmit,
  prefill = {},
}: {
  onSubmit: (v: Values) => void;
  prefill?: { locationName?: string; recipeId?: number; username?: string };
}) {
  const form = useGrocyForm<Values>({
    schema,
    defaultValues: {
      location_id: null,
      shopping_location_id: null,
      recipe_id: null,
      user_id: null,
    },
  });
  return (
    <GrocyForm form={form} onSubmit={(v) => onSubmit(v)} aria-label="Pickers">
      <LocationPicker<Values>
        locations={locations}
        prefillByName={prefill.locationName}
        nextInputSelector="#user_id"
      />
      <ShoppingLocationPicker<Values> shoppingLocations={[{ id: 5, name: "Supermarket" }]} />
      <RecipePicker<Values>
        recipes={[
          { id: 10, name: "Pizza" },
          { id: 11, name: "Soup" },
        ]}
        prefillById={prefill.recipeId}
      />
      <UserPicker<Values>
        label="Done by"
        users={[
          { id: 1, username: "admin", first_name: null, last_name: null },
          { id: 2, username: "jdoe", first_name: "Jane", last_name: "Doe" },
        ]}
        prefillByUsername={prefill.username}
      />
      <SubmitButton action="return">Save</SubmitButton>
    </GrocyForm>
  );
}

describe("entity pickers", () => {
  afterEach(cleanup);

  it("requires location and recipe with the legacy messages; store and user are optional", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<TestForm onSubmit={onSubmit} />, { wrapper: Providers });
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("You have to select a location")).toBeTruthy();
    expect(screen.getByText("You have to select a recipe")).toBeTruthy();
    expect(screen.queryByText("You have to select a store")).toBeNull();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("prefills by name, id and username and focuses the next input", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <TestForm
        onSubmit={onSubmit}
        prefill={{ locationName: "Pan", recipeId: 11, username: "jdoe" }}
      />,
      { wrapper: Providers },
    );
    await waitFor(() =>
      expect((screen.getByRole("combobox", { name: "Location" }) as HTMLInputElement).value).toBe(
        "Pantry",
      ),
    );
    expect((screen.getByRole("combobox", { name: "Recipe" }) as HTMLInputElement).value).toBe(
      "Soup",
    );
    expect((screen.getByRole("combobox", { name: "Done by" }) as HTMLInputElement).value).toBe(
      "Jane Doe",
    );
    expect(document.activeElement?.id).toBe("user_id");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        location_id: 2,
        shopping_location_id: null,
        recipe_id: 11,
        user_id: 2,
      }),
    );
  });

  it("selects a recipe from its grocycode and clears other grocycodes", async () => {
    const user = userEvent.setup();
    render(<TestForm onSubmit={vi.fn()} />, { wrapper: Providers });
    const recipe = screen.getByRole("combobox", { name: "Recipe" }) as HTMLInputElement;
    await user.type(recipe, "grcy:r:10{Tab}");
    expect(recipe.value).toBe("Pizza");
    await user.clear(recipe);
    await user.type(recipe, "grcy:p:10");
    await user.click(document.body);
    expect(recipe.value).toBe("");
  });
});

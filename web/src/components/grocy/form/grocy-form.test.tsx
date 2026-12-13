import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { GrocyApiError } from "@/client/api";
import { ConfirmProvider } from "@/components/providers/confirm-dialog";
import { UserSettingsProvider } from "@/components/providers/user-settings";

import { SAVE_ERROR_MESSAGE } from "./errors";
import {
  CheckboxField,
  ColorField,
  FileField,
  NumberField,
  SelectField,
  SwitchField,
  TextField,
  TextareaField,
} from "./fields";
import { GrocyForm, SubmitButton, useGrocyForm } from "./grocy-form";
import { UNSAVED_CHANGES_TITLE } from "./unsaved-changes";

// jsdom lacks what Radix Checkbox/Switch/Select use.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

const toastError = vi.hoisted(() => vi.fn());
vi.mock("sonner", () => ({ toast: { error: toastError } }));

const schema = z.object({
  name: z.string().min(1, "A name is required"),
  description: z.string(),
  amount: z.number().nullable(),
  location_id: z.number().nullable(),
  active: z.number(),
  is_freezer: z.boolean(),
  color: z.string(),
  picture: z.custom<File | null>(),
});
type Values = z.infer<typeof schema>;

const defaults: Values = {
  name: "",
  description: "",
  amount: 1,
  location_id: null,
  active: 1,
  is_freezer: false,
  color: "",
  picture: null,
};

function Providers({ children }: { children: ReactNode }) {
  return (
    <UserSettingsProvider initial={{ stock_decimal_places_amounts: 2 }}>
      <ConfirmProvider>{children}</ConfirmProvider>
    </UserSettingsProvider>
  );
}

function TestForm({
  onSubmit,
  values = defaults,
}: {
  onSubmit: (values: Values, helpers: { action: string }) => unknown;
  values?: Values;
}) {
  const form = useGrocyForm<Values>({ schema, defaultValues: values });
  return (
    <GrocyForm form={form} onSubmit={onSubmit} initialFocus="name" aria-label="Location">
      <TextField<Values> name="name" label="Name" required />
      <TextareaField<Values> name="description" label="Description" hint="Optional" />
      <NumberField<Values> name="amount" label="Amount" kind="amount" min={0} notEqual={0} />
      <SelectField<Values>
        name="location_id"
        label="Location"
        emptyOption=""
        options={[
          { value: 1, label: "Fridge" },
          { value: 2, label: "Pantry" },
        ]}
      />
      <CheckboxField<Values> name="active" label="Active" numeric />
      <SwitchField<Values> name="is_freezer" label="Is freezer" />
      <ColorField<Values> name="color" label="Color" />
      <FileField<Values> name="picture" label="Picture" />
      <SubmitButton action="continue">Save & continue</SubmitButton>
      <SubmitButton action="return">Save & return</SubmitButton>
      <a href="/elsewhere">Elsewhere</a>
    </GrocyForm>
  );
}

describe("GrocyForm", () => {
  beforeEach(() => toastError.mockReset());
  afterEach(cleanup);

  it("focuses the initial field", async () => {
    render(<TestForm onSubmit={vi.fn()} />, { wrapper: Providers });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText("Name")));
  });

  it("validates with the schema and the number rules, focusing the first error", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<TestForm onSubmit={onSubmit} />, { wrapper: Providers });
    const amount = screen.getByRole("spinbutton", { name: "Amount" });
    await user.clear(amount);
    await user.type(amount, "0");
    await user.click(screen.getByRole("button", { name: "Save & return" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(await screen.findByText("A name is required")).toBeTruthy();
    expect(
      screen.getByText(
        "This cannot be lower than 0 or equal 0 and needs to be a valid number with max. 2 decimal places",
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText("Name").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(screen.getByLabelText("Name"));
  });

  it("submits the values with the chosen action; Enter uses the first button", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<TestForm onSubmit={onSubmit} />, { wrapper: Providers });
    await user.type(screen.getByLabelText("Name"), "Cellar");
    await user.click(screen.getByRole("checkbox", { name: "Active" }));
    await user.click(screen.getByRole("switch", { name: "Is freezer" }));
    await user.click(screen.getByRole("button", { name: "Save & return" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      name: "Cellar",
      amount: 1,
      active: 0,
      is_freezer: true,
      location_id: null,
    });
    expect(onSubmit.mock.calls[0]?.[1]).toEqual({ action: "return" });

    await user.type(screen.getByLabelText("Name"), "{Enter}");
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
    expect(onSubmit.mock.calls[1]?.[1]).toEqual({ action: "continue" });
  });

  it("disables every control while saving and shows the legacy error toast on failure", async () => {
    const user = userEvent.setup();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    let reject: (e: unknown) => void = () => {};
    const onSubmit = vi.fn(
      () =>
        new Promise((_, r) => {
          reject = r;
        }),
    );
    render(<TestForm onSubmit={onSubmit} values={{ ...defaults, name: "Cellar" }} />, {
      wrapper: Providers,
    });
    await user.click(screen.getByRole("button", { name: "Save & return" }));
    await waitFor(() => expect(screen.getByLabelText("Name").matches(":disabled")).toBe(true));
    expect(screen.getByRole("form", { name: "Location" }).getAttribute("aria-busy")).toBe("true");
    await act(async () => reject(new GrocyApiError(400, "UNIQUE constraint failed")));
    await waitFor(() => expect(screen.getByLabelText("Name").matches(":disabled")).toBe(false));
    expect(toastError).toHaveBeenCalledWith(SAVE_ERROR_MESSAGE, {
      description: "UNIQUE constraint failed",
      duration: 20_000,
    });
    expect(consoleError).toHaveBeenCalled();
  });

  it("asks before following a link with unsaved changes", async () => {
    const user = userEvent.setup();
    render(<TestForm onSubmit={vi.fn()} />, { wrapper: Providers });
    await user.type(screen.getByLabelText("Name"), "x");
    await user.click(screen.getByRole("link", { name: "Elsewhere" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog.textContent).toContain(UNSAVED_CHANGES_TITLE);
    await user.click(screen.getByRole("button", { name: "Stay" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("selects an option and keeps its original value type", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<TestForm onSubmit={onSubmit} values={{ ...defaults, name: "A" }} />, {
      wrapper: Providers,
    });
    await user.click(screen.getByRole("combobox", { name: "Location" }));
    await user.click(await screen.findByRole("option", { name: "Pantry" }));
    await user.click(screen.getByRole("button", { name: "Save & return" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ location_id: 2 });
  });
});

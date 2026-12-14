import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { EditFooter, EditPage } from "./edit-page";

describe("EditPage dialog mode", () => {
  afterEach(cleanup);

  it.each([
    ["Escape", "{Escape}"],
    ["Cancel", null],
    ["Save", "save"],
  ])("dialog mode: %s returns focus to the opener (FIX-008 A3)", async (_name, how) => {
    const user = userEvent.setup();
    function Host() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Edit Milk
          </button>
          <EditPage mode="dialog" open={open} onOpenChange={setOpen} title="Edit product">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setOpen(false);
              }}
            >
              <input aria-label="Name" />
              <EditFooter>
                <button type="submit">Save</button>
              </EditFooter>
            </form>
          </EditPage>
        </>
      );
    }
    render(<Host />);
    const opener = screen.getByRole("button", { name: "Edit Milk" });
    await user.click(opener);
    const dialog = await screen.findByRole("dialog", { name: "Edit product" });
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    if (how === "{Escape}") await user.keyboard(how);
    else await user.click(within(dialog).getByRole("button", { name: how ? "Save" : "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });
});

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { ConfirmProvider, useConfirm } from "./confirm-dialog";

function Probe() {
  const confirm = useConfirm();
  const [result, setResult] = useState("none");
  return (
    <>
      <button
        type="button"
        onClick={async () => {
          setResult(String(await confirm({ title: "Delete product 'Milk'?", destructive: true })));
        }}
      >
        Delete
      </button>
      <output>{result}</output>
    </>
  );
}

describe("ConfirmProvider", () => {
  afterEach(cleanup);

  it.each([
    ["Yes", "true"],
    ["No", "false"],
  ])("resolves %s → %s", async (button, expected) => {
    const user = userEvent.setup();
    render(
      <ConfirmProvider>
        <Probe />
      </ConfirmProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect((await screen.findByRole("alertdialog")).textContent).toContain(
      "Delete product 'Milk'?",
    );
    await user.click(screen.getByRole("button", { name: button }));
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe(expected));
  });

  it("resolves false on Escape", async () => {
    const user = userEvent.setup();
    render(
      <ConfirmProvider>
        <Probe />
      </ConfirmProvider>,
    );
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await screen.findByRole("alertdialog");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("false"));
  });
});

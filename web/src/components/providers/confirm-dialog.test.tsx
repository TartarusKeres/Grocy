import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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

  describe("focus return (FIX-008 A3)", () => {
    it.each(["{Escape}", "No", "Yes"])("returns focus to the opener after %s", async (how) => {
      const user = userEvent.setup();
      render(
        <ConfirmProvider>
          <Probe />
        </ConfirmProvider>,
      );
      const opener = screen.getByRole("button", { name: "Delete" });
      await user.click(opener);
      await screen.findByRole("alertdialog");
      if (how === "{Escape}") await user.keyboard(how);
      else await user.click(screen.getByRole("button", { name: how }));
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(opener));
    });

    it("returns focus to the menu button when a menu item asked", async () => {
      const user = userEvent.setup();
      function MenuProbe() {
        const confirm = useConfirm();
        return (
          <DropdownMenu>
            <DropdownMenuTrigger>Actions for Milk</DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onSelect={() => void confirm({ title: "Delete?" })}>
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      }
      render(
        <ConfirmProvider>
          <MenuProbe />
        </ConfirmProvider>,
      );
      const trigger = screen.getByRole("button", { name: "Actions for Milk" });
      await user.click(trigger);
      await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
      await screen.findByRole("alertdialog");
      await user.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(trigger));
    });

    it("after a delete, focuses the same action in the next row", async () => {
      const user = userEvent.setup();
      function List() {
        const confirm = useConfirm();
        const [rows, setRows] = useState(["Milk", "Bread", "Eggs"]);
        return (
          <ul>
            {rows.map((name) => (
              <li key={name}>
                <a href={`#${name}`}>{name}</a>
                <button
                  type="button"
                  onClick={async () => {
                    if (await confirm({ title: `Delete ${name}?` }))
                      setTimeout(() => setRows((r) => r.filter((x) => x !== name)), 20);
                  }}
                >
                  Delete {name}
                </button>
              </li>
            ))}
          </ul>
        );
      }
      render(
        <ConfirmProvider>
          <List />
        </ConfirmProvider>,
      );
      await user.click(screen.getByRole("button", { name: "Delete Bread" }));
      await screen.findByRole("alertdialog");
      await user.click(screen.getByRole("button", { name: "Yes" }));
      await waitFor(() => expect(screen.queryByText("Bread")).toBeNull());
      await waitFor(() =>
        expect(document.activeElement).toBe(screen.getByRole("button", { name: "Delete Eggs" })),
      );
    });
  });
});

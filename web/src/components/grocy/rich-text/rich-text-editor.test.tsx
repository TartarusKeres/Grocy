import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { RichTextContent } from "./rich-text-content";
import { RichTextEditor } from "./rich-text-editor";

afterEach(cleanup);

function Harness({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <label htmlFor="description">Description</label>
      <RichTextEditor id="description" value={value} onChange={setValue} />
      <output data-testid="value">{value}</output>
    </>
  );
}

describe("RichTextEditor", () => {
  it("opens simple content in the visual editor", async () => {
    render(<Harness initial="<p>Hello <strong>world</strong></p>" />);
    const box = await screen.findByRole("textbox", { name: "Description" });
    await waitFor(() => expect(box.innerHTML).toContain("<strong>world</strong>"));
    expect(box.getAttribute("contenteditable")).toBe("true");
    expect(screen.getByRole("toolbar", { name: "Formatting" })).toBeTruthy();
    expect(screen.queryByText(/cannot keep/)).toBeNull();
  });

  it("opens content with unsupported markup as HTML source and keeps it", async () => {
    const html = '<table border="1"><tbody><tr><td>a</td></tr></tbody></table>';
    render(<Harness initial={html} />);
    const source = await screen.findByRole("textbox", { name: "Description" });
    expect(source.tagName).toBe("TEXTAREA");
    expect((source as HTMLTextAreaElement).value).toBe(html);
    expect(screen.getByText(/cannot keep/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Bold" }).hasAttribute("disabled")).toBe(true);

    await userEvent.type(source, "x");
    expect(screen.getByTestId("value").textContent).toBe(`${html}x`);
  });

  it("switches between the visual editor and the code view", async () => {
    render(<Harness initial="<p>Hi</p>" />);
    await screen.findByRole("textbox", { name: "Description" });
    await userEvent.click(screen.getByRole("button", { name: "Code view" }));
    const source = screen.getByRole("textbox", { name: "Description" }) as HTMLTextAreaElement;
    expect(source.tagName).toBe("TEXTAREA");
    await userEvent.clear(source);
    await userEvent.type(source, "<p>Bye</p>");
    await userEvent.click(screen.getByRole("button", { name: "Code view" }));
    const box = screen.getByRole("textbox", { name: "Description" });
    await waitFor(() => expect(box.innerHTML).toContain("Bye"));
    expect(screen.getByTestId("value").textContent).toBe("<p>Bye</p>");
  });
});

describe("RichTextContent", () => {
  it("renders sanitised HTML", async () => {
    const { container } = render(
      <RichTextContent html={'<p>a<script>x</script> <a href="javascript:x">b</a></p>'} />,
    );
    await waitFor(() =>
      expect(container.querySelector("[data-slot=rich-text]")?.innerHTML).toBe("<p>a <a>b</a></p>"),
    );
  });

  it("renders the empty fallback", () => {
    render(<RichTextContent html="" empty={<span>Nothing</span>} />);
    expect(screen.getByText("Nothing")).toBeTruthy();
  });
});

import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { readCustomHtml } from "./custom-html";

describe("readCustomHtml", () => {
  it("returns the raw file, or null when missing", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "grocy-custom-"));
    await writeFile(path.join(dir, "custom_css.html"), "<style>body{color:red}</style>");
    expect(await readCustomHtml("custom_css.html", dir)).toBe("<style>body{color:red}</style>");
    expect(await readCustomHtml("custom_js.html", dir)).toBeNull();
  });
});

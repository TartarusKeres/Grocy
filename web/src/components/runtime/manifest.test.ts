import { describe, expect, it } from "vitest";

import { buildWebManifest, manifestHref, pageTitleOf } from "./manifest";

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");

describe("buildWebManifest (SystemController::Manifest)", () => {
  it("builds the legacy manifest from title and start URL", () => {
    expect(buildWebManifest(b64("Stock overview#/stockoverview?x=1"))).toEqual({
      name: "Grocy Stock overview",
      short_name: "Grocy Stock overview",
      icons: [{ src: "./img/icon-1024.png", sizes: "1024x1024", type: "image/png" }],
      start_url: "/stockoverview?x=1",
      background_color: "#333131",
      theme_color: "#333131",
      display: "standalone",
    });
  });

  it("without data: name 'Grocy ' and start_url null", () => {
    const m = buildWebManifest(null);
    expect(m.name).toBe("Grocy ");
    expect(m.start_url).toBeNull();
  });

  it("keeps only the part up to the second '#', like explode", () => {
    expect(buildWebManifest(b64("T#/a#b#c")).start_url).toBe("/a");
  });

  it("decodes UTF-8 and a '+' that arrived as a space", () => {
    const data = b64("Ünïcödé ~~~>#/x");
    expect(data).toContain("+");
    expect(buildWebManifest(data.replace(/\+/g, " ")).name).toBe("Grocy Ünïcödé ~~~>");
  });

  it("round-trips manifestHref", () => {
    const href = manifestHref("/grocy", "Shopping list", "/grocy/shoppinglist?list=2");
    expect(href.startsWith("/grocy/manifest?data=")).toBe(true);
    const data = new URL(href, "http://x").searchParams.get("data");
    const m = buildWebManifest(data);
    expect(m.name).toBe("Grocy Shopping list");
    expect(m.start_url).toBe("/grocy/shoppinglist?list=2");
  });

  it("strips the title template suffix", () => {
    expect(pageTitleOf("Stock overview | Grocy")).toBe("Stock overview");
    expect(pageTitleOf("Grocy")).toBe("");
  });
});

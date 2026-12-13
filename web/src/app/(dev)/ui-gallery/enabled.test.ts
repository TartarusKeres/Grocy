import { describe, expect, it } from "vitest";

import { uiGalleryEnabled } from "./enabled";

describe("uiGalleryEnabled", () => {
  it("is on in development and test, off in production unless opted in", () => {
    expect(uiGalleryEnabled({ NODE_ENV: "development" })).toBe(true);
    expect(uiGalleryEnabled({ NODE_ENV: "test" })).toBe(true);
    expect(uiGalleryEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(uiGalleryEnabled({ NODE_ENV: "production", GROCY_UI_GALLERY: "1" })).toBe(true);
  });
});

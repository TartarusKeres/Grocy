// Owner WP: P5-14
import { describe, expect, it, vi } from "vitest";

import {
  NO_PICTURE_CHANGE,
  deleteRecipePicture,
  planPictureSave,
  uploadRecipePicture,
} from "./picture";

const file = new File(["x"], "My Pic.png", { type: "image/png" });

describe("recipe picture save plan", () => {
  it("does nothing without a change", () => {
    expect(planPictureSave(NO_PICTURE_CHANGE, "a.jpg", true)).toEqual({});
  });

  it("deletes the current picture in edit mode", () => {
    expect(planPictureSave({ file: null, deleteOnSave: true }, "a.jpg", true)).toEqual({
      pictureFileName: null,
      deleteFileName: "a.jpg",
    });
  });

  it("uploads a new file under a random name", () => {
    const plan = planPictureSave({ file, deleteOnSave: false }, null, true, () => 0);
    expect(plan.upload).toBe(file);
    expect(plan.pictureFileName).toMatch(/mypic\.png$/i);
  });

  it("uses the recipepictures file group", async () => {
    const fetchFn = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    await uploadRecipePicture(fetchFn as unknown as typeof fetch, "a.png", file);
    await deleteRecipePicture(fetchFn as unknown as typeof fetch, "a.png");
    const urls = fetchFn.mock.calls.map((c) => String((c as unknown[])[0]));
    expect(urls.every((u) => u.startsWith("/api/files/recipepictures/"))).toBe(true);
  });
});

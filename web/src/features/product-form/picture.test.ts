import { describe, expect, it, vi } from "vitest";

import {
  NO_PICTURE_CHANGE,
  deleteProductPicture,
  pictureDeleted,
  pictureSelected,
  planPictureSave,
  uploadProductPicture,
} from "./picture";

const file = new File(["x"], "Grüne Äpfel.JPG", { type: "image/jpeg" });
const random = () => 0.5; // (0.5).toString(36) = "0.i"

describe("planPictureSave (productform.js save button)", () => {
  it("changes nothing without a new file or delete", () => {
    expect(planPictureSave(NO_PICTURE_CHANGE, "a.jpg", true)).toEqual({});
  });

  it("names a new file RandomString() + CleanFileName(name)", () => {
    expect(planPictureSave(pictureSelected(file), null, false, random)).toEqual({
      pictureFileName: "iigrueneaepfel.jpg",
      upload: file,
    });
  });

  it("deletes the current picture on save in edit mode", () => {
    expect(planPictureSave(pictureDeleted(), "a.jpg", true)).toEqual({
      pictureFileName: null,
      deleteFileName: "a.jpg",
    });
    expect(planPictureSave(pictureDeleted(), null, true)).toEqual({ pictureFileName: null });
  });

  it("ignores the delete in create mode and a new file cancels it", () => {
    expect(planPictureSave(pictureDeleted(), null, false)).toEqual({});
    expect(pictureSelected(file).deleteOnSave).toBe(false);
  });
});

describe("file requests", () => {
  it("uploads and deletes through /api/files/productpictures/<base64>", async () => {
    const fetchFn = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    await uploadProductPicture(fetchFn as unknown as typeof fetch, "a.jpg", file);
    await deleteProductPicture(fetchFn as unknown as typeof fetch, "a.jpg");
    expect(fetchFn.mock.calls).toEqual([
      [
        "/api/files/productpictures/YS5qcGc=",
        { method: "PUT", body: file, headers: { "Content-Type": "image/jpeg" } },
      ],
      ["/api/files/productpictures/YS5qcGc=", { method: "DELETE", body: null, headers: undefined }],
    ]);
  });

  it("throws the API error message", async () => {
    const fetchFn = vi.fn(() =>
      Promise.resolve(Response.json({ error_message: "Invalid filename" }, { status: 400 })),
    );
    await expect(
      uploadProductPicture(fetchFn as unknown as typeof fetch, "a.jpg", file),
    ).rejects.toThrow("Invalid filename");
  });
});

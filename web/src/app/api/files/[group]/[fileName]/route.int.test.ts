import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { RequestContext } from "@/server/contracts";
import { createTestRequestContext } from "@/server/contracts/testing";

import { fixturePath } from "../../../../../../tests/helpers";

const dataPath = mkdtempSync(path.join(os.tmpdir(), "grocy-files-"));
const base = createTestRequestContext();
const ctx: RequestContext = { ...base, config: { ...base.config, dataPath } };

vi.mock("@/server/auth/api-context", () => ({
  resolveApiRequestContext: () => Promise.resolve(ctx),
}));

const { GET, PUT, DELETE } = await import("./route");

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
const storage = path.join(dataPath, "storage");

function call(
  handler: typeof GET,
  group: string,
  fileName: string,
  { query = "", body }: { query?: string; body?: BodyInit } = {},
) {
  const method = handler === PUT ? "PUT" : handler === DELETE ? "DELETE" : "GET";
  const request = new Request(`http://localhost/api/files/${group}/${fileName}${query}`, {
    method,
    body: body ?? null,
    headers: body ? { "Content-Type": "application/octet-stream" } : {},
  });
  return handler(request, { params: Promise.resolve({ group, fileName }) });
}

async function size(response: Response) {
  const meta = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
  return `${meta.width}x${meta.height}`;
}

beforeEach(() => {
  rmSync(storage, { recursive: true, force: true });
  cpSync(fixturePath("edge", "storage"), storage, { recursive: true });
});

afterAll(() => rmSync(dataPath, { recursive: true, force: true }));

describe("GET /api/files/{group}/{fileName}", () => {
  it("serves a file inline with its type and the cache header", async () => {
    const res = await call(GET, "productpictures", b64("tomatoes.jpg"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(res.headers.get("cache-control")).toBe("private, max-age=2592000");
    expect(res.headers.get("content-disposition")).toContain('inline; filename="tomatoes.jpg"');
    expect(Buffer.from(await res.arrayBuffer())).toEqual(
      readFileSync(path.join(storage, "productpictures", "tomatoes.jpg")),
    );
  });

  it("serves a PDF and uses the download name after `_`", async () => {
    const res = await call(GET, "userfiles", `${b64("milk-datasheet.pdf")}_${b64("Milk.pdf")}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toContain('filename="Milk.pdf"');
  });

  // Sizes and cached names observed on the legacy oracle (edge).
  it.each([
    ["?force_serve_as=picture&best_fit_width=400", "400x267", "tomatoes__downscaledtoautox400.jpg"],
    [
      "?force_serve_as=picture&best_fit_width=32&best_fit_height=32",
      "32x21",
      "tomatoes__downscaledto32x32.jpg",
    ],
    [
      "?force_serve_as=picture&best_fit_width=600&best_fit_height=100",
      "150x100",
      "tomatoes__downscaledto100x600.jpg",
    ],
    [
      "?force_serve_as=picture&best_fit_width=1000",
      "480x320",
      "tomatoes__downscaledtoautox1000.jpg",
    ],
    [
      "?force_serve_as=picture&best_fit_width=abc",
      "480x320",
      "tomatoes__downscaledtoautoxauto.jpg",
    ],
  ])("downscales %s", async (query, expected, cached) => {
    const res = await call(GET, "productpictures", b64("tomatoes.jpg"), { query });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(res.headers.get("content-disposition")).toContain('filename="tomatoes.jpg"');
    expect(await size(res)).toBe(expected);
    expect(readdirSync(path.join(storage, "productpictures"))).toContain(cached);
    // Second request is served from the cached copy.
    const again = await call(GET, "productpictures", b64("tomatoes.jpg"), { query });
    expect(await size(again)).toBe(expected);
  });

  it("ignores the downscale parameters without force_serve_as=picture", async () => {
    const res = await call(GET, "productpictures", b64("tomatoes.jpg"), {
      query: "?best_fit_width=10",
    });
    expect(await size(res)).toBe("480x320");
    expect(readdirSync(path.join(storage, "productpictures"))).toEqual(["tomatoes.jpg"]);
  });

  it.each([
    ["foo", b64("tomatoes.jpg"), "", "Invalid file group"],
    ["productpictures", b64("nodot"), "", "Invalid filename"],
    ["productpictures", b64("../../config.json"), "", "Invalid filename"],
    ["productpictures", b64("missing.jpg"), "", "File not found"],
    ["productpictures", b64("missing.jpg"), "?force_serve_as=picture", "File does not exist"],
    ["userfiles", b64("milk-datasheet.pdf"), "?force_serve_as=picture", "Unsupported file type"],
  ])("404 for %s/%s%s", async (group, name, query, message) => {
    const res = await call(GET, group, name, { query });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error_message: message });
  });

  it("sandboxes active content", async () => {
    await call(PUT, "userfiles", b64("x.svg"), {
      body: "<svg xmlns='http://www.w3.org/2000/svg'/>",
    });
    const res = await call(GET, "userfiles", b64("x.svg"));
    expect(res.headers.get("content-type")).toBe("image/svg+xml");
    expect(res.headers.get("content-security-policy")).toContain("sandbox");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });
});

describe("PUT /api/files/{group}/{fileName}", () => {
  it("stores the raw body and never overwrites", async () => {
    const res = await call(PUT, "userfiles", b64("note.txt"), { body: "hello world\n" });
    expect(res.status).toBe(204);
    expect(readFileSync(path.join(storage, "userfiles", "note.txt"), "utf8")).toBe("hello world\n");

    const again = await call(PUT, "userfiles", b64("note.txt"), { body: "other" });
    expect(again.status).toBe(400);
    expect(await again.json()).toEqual({ error_message: "Error while creating file note.txt" });
    expect(readFileSync(path.join(storage, "userfiles", "note.txt"), "utf8")).toBe("hello world\n");

    const served = await call(GET, "userfiles", b64("note.txt"));
    expect(served.headers.get("content-type")).toBe("text/plain");
  });

  it("creates a missing group folder", async () => {
    rmSync(path.join(storage, "recipepictures"), { recursive: true });
    const res = await call(PUT, "recipepictures", b64("a.jpg"), { body: "x" });
    expect(res.status).toBe(204);
  });

  it.each([
    ["foo", b64("note.txt"), "Invalid file group"],
    ["userfiles", b64("a/b.txt"), "Invalid filename"],
    ["userfiles", b64("../x.txt"), "Invalid filename"],
    ["userfiles", b64("..\\..\\x.txt"), "Invalid filename"],
  ])("400 for %s/%s", async (group, name, message) => {
    const res = await call(PUT, group, name, { body: "x" });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error_message: message });
    expect(existsSync(path.join(dataPath, "x.txt"))).toBe(false);
  });
});

describe("DELETE /api/files/{group}/{fileName}", () => {
  it("deletes an image and its downscaled copies", async () => {
    await call(GET, "productpictures", b64("tomatoes.jpg"), {
      query: "?force_serve_as=picture&best_fit_width=400",
    });
    await call(GET, "productpictures", b64("tomatoes.jpg"), {
      query: "?force_serve_as=picture&best_fit_height=64&best_fit_width=64",
    });
    expect(readdirSync(path.join(storage, "productpictures"))).toHaveLength(3);
    const res = await call(DELETE, "productpictures", b64("tomatoes.jpg"));
    expect(res.status).toBe(204);
    expect(readdirSync(path.join(storage, "productpictures"))).toEqual([]);
  });

  it("deletes other files and ignores missing ones", async () => {
    expect((await call(DELETE, "userfiles", b64("milk-datasheet.pdf"))).status).toBe(204);
    expect(existsSync(path.join(storage, "userfiles", "milk-datasheet.pdf"))).toBe(false);
    expect((await call(DELETE, "userfiles", b64("milk-datasheet.pdf"))).status).toBe(204);
  });

  it("400 for an invalid name", async () => {
    const res = await call(DELETE, "productpictures", b64("bad"));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error_message: "Invalid filename" });
  });
});

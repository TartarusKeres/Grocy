// Owner WP: P8-04b
/**
 * Full security review (P8-04b) of the files API (P2-18/P3-11): no name, however encoded, reaches
 * outside `<data>/storage/<group>`, and files that a browser would run as a page on Grocy's origin
 * (HTML, SVG) are served sandboxed with `nosniff`.
 */
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterAll, describe, expect, it, vi } from "vitest";

import type { RequestContext } from "@/server/contracts";
import { createTestRequestContext } from "@/server/contracts/testing";

const dataPath = mkdtempSync(path.join(os.tmpdir(), "grocy-sec-files-"));
const base = createTestRequestContext();
const ctx: RequestContext = { ...base, config: { ...base.config, dataPath } };

vi.mock("@/server/auth/api-context", () => ({
  resolveApiRequestContext: () => Promise.resolve(ctx),
}));

const { GET, PUT, DELETE } = await import("@/app/api/files/[group]/[fileName]/route");

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");

function call(method: "GET" | "PUT" | "DELETE", group: string, fileName: string, body?: string) {
  const handler = { GET, PUT, DELETE }[method];
  const request = new Request(`http://localhost/api/files/${group}/${fileName}`, {
    method,
    body: body ?? null,
    headers: body ? { "Content-Type": "application/octet-stream" } : {},
  });
  return handler(request, { params: Promise.resolve({ group, fileName }) });
}

// A file next to the storage folder that a traversal would reach.
const secret = path.join(dataPath, "secret.txt");
writeFileSync(secret, "top secret");
mkdirSync(path.join(dataPath, "storage", "productpictures"), { recursive: true });

afterAll(() => rmSync(dataPath, { recursive: true, force: true }));

const TRAVERSALS = [
  "../secret.txt",
  "../../secret.txt",
  "..\\..\\secret.txt",
  "x/../../secret.txt",
  "/etc/passwd",
  "..",
  ".",
  "secret.txt\0.png",
];

describe("files API path traversal", () => {
  it.each(TRAVERSALS)("GET/PUT/DELETE refuse %j", async (name) => {
    const encoded = b64(name);
    const get = await call("GET", "productpictures", encoded);
    expect(get.status).toBe(404);
    expect(await get.text()).not.toContain("top secret");
    expect((await call("PUT", "productpictures", encoded, "x")).status).toBe(400);
    expect((await call("DELETE", "productpictures", encoded)).status).toBe(400);
    expect(existsSync(secret)).toBe(true);
  });

  it("refuses groups outside the legacy list", async () => {
    for (const group of ["..", "../storage", "plugins", "storage"]) {
      expect((await call("GET", group, b64("secret.txt"))).status).toBe(404);
      expect((await call("PUT", group, b64("x.mjs"), "export default 1")).status).toBe(400);
    }
    expect(existsSync(path.join(dataPath, "plugins"))).toBe(false);
  });

  it("keeps downscaled copies inside the group folder", async () => {
    const res = await call(
      "GET",
      "productpictures",
      `${b64("../secret.txt")}?force_serve_as=picture&best_fit_width=10`,
    );
    expect(res.status).toBe(404);
  });

  it("never sends a download name header that breaks out of Content-Disposition", async () => {
    await call("PUT", "productpictures", b64("a.txt"), "hello");
    const res = await call("GET", "productpictures", `${b64("a.txt")}_${b64('x"evil.txt')}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toBe(
      `inline; filename="x_evil.txt"; filename*=UTF-8''${encodeURIComponent('x"evil.txt')}`,
    );
  });
});

describe("active content", () => {
  it.each([
    ["page.html", "<!DOCTYPE html><script>alert(1)</script>"],
    ["image.svg", '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'],
    ["fake.png", "<html><script>alert(1)</script></html>"],
  ])("%s is sandboxed", async (name, content) => {
    expect((await call("PUT", "userfiles", b64(name), content)).status).toBe(204);
    const res = await call("GET", "userfiles", b64(name));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-security-policy")).toMatch(/^sandbox;/);
  });

  it("serves other markup as text/plain with nosniff", async () => {
    await call("PUT", "userfiles", b64("note.txt"), " <script>alert(1)</script>");
    const res = await call("GET", "userfiles", b64("note.txt"));
    expect(res.headers.get("content-type")).toBe("text/plain");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });
});

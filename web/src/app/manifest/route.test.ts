import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";

const getPageRequestContext = vi.hoisted(() => vi.fn());
vi.mock("@/server/auth", () => ({ getPageRequestContext }));

const { GET } = await import("./route");

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");

describe("GET /manifest (SystemController::Manifest)", () => {
  it("answers the manifest JSON of the page", async () => {
    getPageRequestContext.mockResolvedValue({ authenticated: true });
    const data = encodeURIComponent(b64("Stock overview#/stockoverview"));
    const response = await GET(new NextRequest(`http://localhost/manifest?data=${data}`));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(await response.json()).toEqual({
      name: "Grocy Stock overview",
      short_name: "Grocy Stock overview",
      icons: [{ src: "./img/icon-1024.png", sizes: "1024x1024", type: "image/png" }],
      start_url: "/stockoverview",
      background_color: "#333131",
      theme_color: "#333131",
      display: "standalone",
    });
  });

  it("without data: still 200 with start_url null", async () => {
    getPageRequestContext.mockResolvedValue({ authenticated: true });
    const body = (await (await GET(new NextRequest("http://localhost/manifest"))).json()) as {
      name: string;
      start_url: unknown;
    };
    expect(body.name).toBe("Grocy ");
    expect(body.start_url).toBeNull();
  });

  it("needs a session (the page context redirects to /login)", async () => {
    const redirect = new Error("NEXT_REDIRECT");
    getPageRequestContext.mockRejectedValue(redirect);
    await expect(GET(new NextRequest("http://localhost/manifest"))).rejects.toBe(redirect);
  });
});

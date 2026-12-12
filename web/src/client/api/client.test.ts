import { describe, expect, it } from "vitest";
import { createApiClient } from "./client";
import { GrocyApiError } from "./errors";
import { uploadFile } from "./upload";

const json = (status: number, body: unknown) =>
  Promise.resolve(
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }),
  );

describe("api client", () => {
  it("makes a typed call", async () => {
    let url = "";
    const c = createApiClient(
      ((r: Request) => {
        url = r.url;
        return json(200, []);
      }) as unknown as typeof fetch,
      "http://x",
    );
    const { data } = await c.GET("/objects/{entity}", { params: { path: { entity: "products" } } });
    expect(url).toContain("/api/objects/products");
    expect(data).toEqual([]);
  });

  it("throws GrocyApiError with error_message", async () => {
    const c = createApiClient(
      (() => json(400, { error_message: "Nope" })) as unknown as typeof fetch,
      "http://x",
    );
    await expect(
      c.GET("/objects/{entity}", { params: { path: { entity: "x" } } }),
    ).rejects.toMatchObject({
      status: 400,
      message: "Nope",
    });
    await expect(
      c.GET("/objects/{entity}", { params: { path: { entity: "x" } } }),
    ).rejects.toBeInstanceOf(GrocyApiError);
  });

  it("uploads with base64 name", async () => {
    let url = "";
    await uploadFile(new Blob(["a"]), "productpictures", "a.jpg", ((u: string) => {
      url = u;
      return Promise.resolve(new Response(null, { status: 204 }));
    }) as unknown as typeof fetch);
    expect(url).toBe(`/api/files/productpictures/${btoa("a.jpg")}`);
  });
});

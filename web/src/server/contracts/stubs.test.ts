import { describe, expect, it } from "vitest";

import { NotImplementedError } from "./errors";
import { VIEW_SCHEMA } from "./legacy-schema";
import { isStubHook, stubApiRoute, stubHook, stubModel, stubReadModel } from "./stubs";
import { createTestRequestContext } from "./testing";

const routeContext = { params: Promise.resolve({}) };

describe("stub factories", () => {
  it("stubApiRoute answers every listed method and OPTIONS with 501 JSON", async () => {
    const handlers = stubApiRoute("P9-91", ["GET", "POST"]);
    expect(Object.keys(handlers).sort()).toEqual(["GET", "OPTIONS", "POST"]);
    for (const handler of [handlers.GET, handlers.POST, handlers.OPTIONS]) {
      const response = await handler(
        new Request("http://localhost/api/objects/products"),
        routeContext,
      );
      expect(response.status).toBe(501);
      expect(await response.json()).toEqual({ error_message: "Not implemented (WP P9-91)" });
    }
  });

  it("stubReadModel exposes the legacy columns and rejects queries", async () => {
    const model = stubReadModel("stock_current", "P9-93");
    expect(model.name).toBe("stock_current");
    expect(model.stub).toBe(true);
    expect(model.columns).toEqual(VIEW_SCHEMA.stock_current.map((c) => c.name));
    await expect(model.query(createTestRequestContext())).rejects.toBeInstanceOf(
      NotImplementedError,
    );
  });

  it("stubHook keeps the trigger metadata and is marked as stub", async () => {
    const hook = stubHook(
      { name: "stock_log_INS", table: "stock_log", timing: "AFTER", event: "INSERT" },
      "P9-94",
    );
    expect(isStubHook(hook)).toBe(true);
    expect(hook).toMatchObject({ name: "stock_log_INS", table: "stock_log", timing: "AFTER" });
    const ctx = { ...createTestRequestContext(), repository: {} as never, hookStack: [] };
    await expect(hook.run(ctx, {} as never, undefined)).rejects.toThrow(
      "Not implemented (WP P9-94): hook stock_log_INS",
    );
  });

  it("stubModel throws on use but is safe to import and await", async () => {
    const model = stubModel("products", "P9-95");
    expect(() => model.find()).toThrow("Not implemented (WP P9-95): model products");
    expect(await Promise.resolve(model)).toBe(model);
    expect(String(Object.prototype.toString.call(model))).toBe("[object Object]");
  });
});

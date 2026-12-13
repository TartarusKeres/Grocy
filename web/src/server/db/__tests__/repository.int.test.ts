// Owner WP: P1-04
import mongoose from "mongoose";
import { beforeEach, describe, expect, it } from "vitest";

import {
  ConstraintError,
  ValidationError,
  runWithRequestContext,
  type AnyTriggerHook,
  type HookContext,
  type RequestContext,
} from "@/server/contracts";
import { TEST_NOW, createFixedClock } from "@/server/contracts/testing";

import { getDbChangeCount, getDbChangedTime, setDbChangedTime } from "../changed-time";
import { getCounter } from "../counters";
import { ensureDatabase } from "../startup";
import { createRepository, repository, type HookSource } from "../repository";
import { legacySchema } from "../schema";
import { setupTestDatabase } from "../testing";
import { afterCommit, currentSession, inTransaction, withTransaction } from "../transaction";

const db = setupTestDatabase("p1_04_repo");

const PREFIX = "SQLSTATE[23000]: Integrity constraint violation: 19 ";

type Row = Record<string, unknown>;

/** A hook source made of `list` (in firing order). */
function hookSource(list: readonly AnyTriggerHook[]): HookSource {
  return (target, timing, event) =>
    list.filter((h) => h.table === target && h.timing === timing && h.event === event);
}

function hook(
  name: string,
  table: string,
  timing: AnyTriggerHook["timing"],
  event: AnyTriggerHook["event"],
  run: (ctx: HookContext, NEW: Row | undefined, OLD: Row | undefined) => Promise<void>,
  extra: Partial<AnyTriggerHook> = {},
): AnyTriggerHook {
  return { name, table, timing, event, run, ...extra } as unknown as AnyTriggerHook;
}

function inCtx<T>(ctx: RequestContext, fn: () => Promise<T>): Promise<T> {
  return runWithRequestContext(ctx, fn);
}

beforeEach(async () => {
  await db.reset();
});

describe("reads and inserts", () => {
  it("applies defaults and affinity and returns legacy rows ('' → null)", async () => {
    const repo = db.repository({ hooks: hookSource([]) });
    const id = await repo.insert("locations", {
      name: "Fridge",
      description: "",
      is_freezer: "1" as unknown as number,
    });
    expect(id).toBe(1);
    expect(await repo.findById("locations", id)).toEqual({
      id: 1,
      name: "Fridge",
      description: null,
      row_created_timestamp: TEST_NOW,
      is_freezer: 1,
      active: 1,
    });
    const raw = db.repository({ hooks: hookSource([]), raw: true });
    expect((await raw.findById("locations", id))?.description).toBe("");
  });

  it("filters, sorts (NULL first), limits and counts like SQLite", async () => {
    const repo = db.repository({ hooks: hookSource([]) });
    await repo.insert("product_groups", { name: "b", description: "x" });
    await repo.insert("product_groups", { name: "a" });
    await repo.insert("product_groups", { name: "c", description: "a" });
    const names = async (rows: Promise<readonly { name: string }[]>) =>
      (await rows).map((r) => r.name);
    expect(await names(repo.find("product_groups", { id: "2" as unknown as number }))).toEqual([
      "a",
    ]);
    expect(
      await names(repo.find("product_groups", undefined, { sort: [["description", "asc"]] })),
    ).toEqual(["a", "c", "b"]);
    expect(
      await names(repo.find("product_groups", {}, { sort: [["name", "desc"]], skip: 1, limit: 1 })),
    ).toEqual(["b"]);
    expect(await repo.find("product_groups", {}, { limit: 0 })).toEqual([]);
    expect(await repo.count("product_groups", { description: { $nin: ["x", null] } })).toBe(1);
    expect((await repo.findOne("product_groups", {}, { sort: [["name", "asc"]] }))?.name).toBe("a");
    expect(await repo.findOne("product_groups", { name: "zz" })).toBeNull();
    await expect(repo.find("product_groups", { nope: 1 } as never)).rejects.toThrow(
      ValidationError,
    );
  });

  it("allocates ids like AUTOINCREMENT: never reused, explicit ids raise the counter", async () => {
    const repo = db.repository({ hooks: hookSource([]) });
    for (const name of ["a", "b", "c"]) await repo.insert("product_groups", { name });
    await repo.delete("product_groups", { id: 3 });
    expect(await repo.insert("product_groups", { name: "d" })).toBe(4);
    expect(await repo.insert("product_groups", { id: 10, name: "e" })).toBe(10);
    expect(await repo.insert("product_groups", { name: "f" })).toBe(11);
    await repo.delete("product_groups", {});
    expect(await repo.insert("product_groups", { name: "g" })).toBe(12);
    expect(await getCounter(await ensureDatabase(db.database), "product_groups")).toBe(12);
    await expect(repo.insert("product_groups", { id: 12, name: "h" })).rejects.toThrow(
      `${PREFIX}UNIQUE constraint failed: product_groups.id`,
    );
    await expect(
      repo.insert("product_groups", { id: 1.5 as unknown as number, name: "i" }),
    ).rejects.toThrow("datatype mismatch");
  });

  it("enforces NOT NULL and UNIQUE with the legacy messages ('' conflicts, NULL does not)", async () => {
    const repo = db.repository({ hooks: hookSource([]) });
    await expect(repo.insert("locations", {} as never)).rejects.toThrow(
      `${PREFIX}NOT NULL constraint failed: locations.name`,
    );
    await expect(
      repo.insert("locations", { name: "x", active: null as unknown as number }),
    ).rejects.toThrow(`${PREFIX}NOT NULL constraint failed: locations.active`);
    await expect(repo.insert("no_such_table" as "locations", { name: "x" })).rejects.toThrow(
      "Unknown table",
    );
    await repo.insert("product_groups", { name: "A" });
    const error = await repo.insert("product_groups", { name: "A" }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ConstraintError);
    expect((error as Error).message).toBe(`${PREFIX}UNIQUE constraint failed: product_groups.name`);
    await repo.insert("product_groups", { name: "a" }); // BINARY collation: case-sensitive
    await repo.insert("cache__products_average_price", { product_id: null, price: 1 });
    await repo.insert("cache__products_average_price", { product_id: null, price: 2 });
    await repo.insert("cache__products_average_price", { product_id: "" as never, price: 3 });
    await expect(
      repo.insert("cache__products_average_price", { product_id: "" as never, price: 4 }),
    ).rejects.toThrow(
      `${PREFIX}UNIQUE constraint failed: cache__products_average_price.product_id`,
    );
    await expect(repo.update("product_groups", { name: "a" }, { name: "A" })).rejects.toThrow(
      `${PREFIX}UNIQUE constraint failed: product_groups.name`,
    );
    expect(await repo.update("product_groups", { name: "A" }, { name: "A" })).toBe(1);
  });

  it("insertOrReplace removes conflicting rows without DELETE hooks", async () => {
    const events: string[] = [];
    const record = (label: string) => (_c: HookContext, NEW?: Row, OLD?: Row) => {
      events.push(`${label}:${String(NEW?.name ?? OLD?.name)}`);
      return Promise.resolve();
    };
    const repo = db.repository({
      hooks: hookSource([
        hook("bi", "product_groups", "BEFORE", "INSERT", record("BI")),
        hook("ai", "product_groups", "AFTER", "INSERT", record("AI")),
        hook("bd", "product_groups", "BEFORE", "DELETE", record("BD")),
        hook("ad", "product_groups", "AFTER", "DELETE", record("AD")),
      ]),
    });
    await repo.insert("product_groups", { name: "A", description: "old" });
    const id = await repo.insertOrReplace("product_groups", {
      name: "A",
      description: "new",
      active: null as unknown as number,
    });
    expect(id).toBe(2);
    expect(events).toEqual(["BI:A", "AI:A", "BI:A", "AI:A"]);
    expect(await repo.find("product_groups")).toEqual([
      { id: 2, name: "A", description: "new", active: 1, row_created_timestamp: TEST_NOW },
    ]);
    expect(await repo.insertOrReplace("product_groups", { id: 2, name: "B" })).toBe(2);
    expect(await repo.find("product_groups")).toEqual([
      { id: 2, name: "B", description: null, active: 1, row_created_timestamp: TEST_NOW },
    ]);
  });

  it("rejects CHECK violations through the model validators", async () => {
    const CheckedLocations = mongoose.model(
      "p1_04_checked_locations",
      legacySchema("locations", {
        name: { type: String, required: true },
        description: String,
        row_created_timestamp: String,
        is_freezer: Number,
        active: {
          type: Number,
          enum: { values: [0, 1], message: "CHECK constraint failed: active IN (0, 1)" },
        },
      }),
    );
    const repo = db.repository({
      hooks: hookSource([]),
      models: { locations: CheckedLocations },
    });
    await expect(repo.insert("locations", { name: "x", active: 5 })).rejects.toThrow(
      `${PREFIX}CHECK constraint failed: active IN (0, 1)`,
    );
    const id = await repo.insert("locations", { name: "" });
    await expect(repo.update("locations", { id }, { active: 2 })).rejects.toThrow(
      "CHECK constraint failed: active IN (0, 1)",
    );
    expect(await repo.update("locations", { id }, { is_freezer: 1 })).toBe(1);
  });
});

describe("hooks", () => {
  it("fires per row: BEFORE → write → AFTER, with raw frozen NEW/OLD", async () => {
    const events: string[] = [];
    const repo = db.repository({
      hooks: hookSource([
        hook("bu", "product_groups", "BEFORE", "UPDATE", async (ctx, NEW, OLD) => {
          const stored = await ctx.repository.findById("product_groups", OLD?.id as number);
          events.push(
            `BU ${String(OLD?.name)}→${String(NEW?.name)} stored=${String(stored?.name)}`,
          );
          expect(Object.isFrozen(NEW)).toBe(true);
          expect(OLD?.description).toBe("");
        }),
        hook("au", "product_groups", "AFTER", "UPDATE", async (ctx, NEW) => {
          const stored = await ctx.repository.findById("product_groups", NEW?.id as number);
          events.push(
            `AU stored=${String(stored?.name)} desc=${JSON.stringify(stored?.description)}`,
          );
        }),
        hook("bd", "product_groups", "BEFORE", "DELETE", async (ctx, NEW, OLD) => {
          expect(NEW).toBeUndefined();
          events.push(`BD ${await ctx.repository.count("product_groups")}`);
          expect(OLD?.id).toBeTypeOf("number");
        }),
        hook("ad", "product_groups", "AFTER", "DELETE", async (ctx) => {
          events.push(`AD ${await ctx.repository.count("product_groups")}`);
        }),
        hook("bi", "product_groups", "BEFORE", "INSERT", (_ctx, NEW) => {
          events.push(`BI id=${String(NEW?.id)}`);
          return Promise.resolve();
        }),
        hook("ai", "product_groups", "AFTER", "INSERT", (_ctx, NEW) => {
          events.push(`AI id=${String(NEW?.id)}`);
          return Promise.resolve();
        }),
      ]),
    });
    await repo.insert("product_groups", { name: "a", description: "" });
    await repo.insert("product_groups", { name: "b", description: "" });
    expect(events.splice(0)).toEqual(["BI id=undefined", "AI id=1", "BI id=undefined", "AI id=2"]);

    const updated = await repo.update("product_groups", {}, (row) => ({
      name: `${String(row.name)}!`,
    }));
    expect(updated).toBe(2);
    expect(events.splice(0)).toEqual([
      "BU a→a! stored=a",
      'AU stored=a! desc=""',
      "BU b→b! stored=b",
      'AU stored=b! desc=""',
    ]);

    expect(await repo.delete("product_groups", { name: { $in: ["a!", "b!"] } })).toBe(2);
    expect(events.splice(0)).toEqual(["BD 2", "AD 1", "BD 1", "AD 0"]);
    expect(await repo.update("product_groups", { id: 99 }, { name: "x" })).toBe(0);
  });

  it("honours `when` and skips stub hooks", async () => {
    const ran: string[] = [];
    const repo = db.repository({
      hooks: hookSource([
        hook(
          "only_b",
          "product_groups",
          "AFTER",
          "INSERT",
          (_c, NEW) => {
            ran.push(String(NEW?.name));
            return Promise.resolve();
          },
          { when: (_c: HookContext, NEW: Row) => NEW.name === "b" } as never,
        ),
        hook("stub", "product_groups", "AFTER", "INSERT", () => Promise.reject(new Error("stub")), {
          stub: true,
        }),
      ]),
    });
    await repo.insert("product_groups", { name: "a" });
    await repo.insert("product_groups", { name: "b" });
    expect(ran).toEqual(["b"]);
  });

  it("is non-recursive: a hook never re-fires itself, other hooks fire on nested writes", async () => {
    const stacks: string[][] = [];
    const repo = db.repository({
      hooks: hookSource([
        hook("touch_self", "product_groups", "AFTER", "UPDATE", async (ctx, NEW) => {
          await ctx.repository.update(
            "product_groups",
            { id: NEW?.id as number },
            {
              description: `${String(NEW?.description ?? "")}+`,
            },
          );
          await ctx.repository.insert("locations", { name: `loc ${String(NEW?.id)}` });
        }),
        hook("count_updates", "product_groups", "AFTER", "UPDATE", (ctx) => {
          stacks.push([...ctx.hookStack]);
          return Promise.resolve();
        }),
        hook("location_added", "locations", "AFTER", "INSERT", (ctx) => {
          stacks.push([...ctx.hookStack]);
          return Promise.resolve();
        }),
      ]),
    });
    const id = await repo.insert("product_groups", { name: "a" });
    expect(await repo.update("product_groups", { id }, { name: "b" })).toBe(1);
    expect((await repo.findById("product_groups", id))?.description).toBe("+");
    expect(stacks).toEqual([
      ["touch_self", "count_updates"],
      ["touch_self", "location_added"],
      ["count_updates"],
    ]);
    expect(await repo.count("locations")).toBe(1);
  });

  it("rolls the statement back when a hook throws, with the legacy message", async () => {
    const committed: string[] = [];
    const repo = db.repository({
      hooks: hookSource([
        hook("side_effect", "product_groups", "AFTER", "INSERT", async (ctx, NEW) => {
          await ctx.repository.insert("locations", { name: `for ${String(NEW?.name)}` });
          ctx.afterCommit(() => {
            committed.push(String(NEW?.name));
          });
        }),
        hook("reject_bad", "product_groups", "AFTER", "INSERT", (_ctx, NEW) => {
          if (NEW?.name === "bad") throw new ConstraintError("Bad name");
          return Promise.resolve();
        }),
      ]),
    });
    const before = await getDbChangeCount(db.database);
    const error = await repo.insert("product_groups", { name: "bad" }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ConstraintError);
    expect((error as Error).message).toBe(`${PREFIX}Bad name`);
    expect(((error as Error).cause as Error).message).toBe("Bad name");
    expect(await repo.count("product_groups")).toBe(0);
    expect(await repo.count("locations")).toBe(0);
    expect(await getDbChangeCount(db.database)).toBe(before);

    await expect(
      inCtx(db.context(), () =>
        withTransaction(async () => {
          await repo.insert("product_groups", { name: "good" });
          await repo.insert("product_groups", { name: "bad" });
        }),
      ),
    ).rejects.toThrow(`${PREFIX}Bad name`);
    expect(await repo.count("product_groups")).toBe(0);
    expect(await repo.insert("product_groups", { name: "good" })).toBe(1);
    expect(committed).toEqual(["good"]);
  });

  it("runs only INSTEAD OF hooks for writes to stock_next_use", async () => {
    const seen: string[] = [];
    const repo = db.repository({
      hooks: hookSource([
        hook("stock_next_use_INS", "stock_next_use", "INSTEAD OF", "INSERT", async (ctx, NEW) => {
          seen.push(`${String(NEW?.product_id)}/${String(NEW?.amount)}`);
          await ctx.repository.insert("stock", {
            product_id: NEW?.product_id as number,
            amount: NEW?.amount as number,
            stock_id: NEW?.stock_id as string,
          });
        }),
        hook("never", "stock_next_use", "BEFORE", "INSERT", () =>
          Promise.reject(new Error("BEFORE on a view")),
        ),
      ]),
    });
    expect(
      await repo.insert("stock_next_use", { product_id: "3", amount: 2, stock_id: "s1" } as never),
    ).toBeNull();
    expect(seen).toEqual(["3/2"]);
    expect(await repo.find("stock")).toMatchObject([{ id: 1, product_id: 3, amount: 2 }]);
    await expect(repo.insert("stock_next_use", { nope: 1 } as never)).rejects.toThrow(
      "has no column named nope",
    );
  });
});

describe("transactions", () => {
  it("nests: inner calls join the outer transaction and see its writes", async () => {
    const ctx = db.context();
    const repo = db.repository({ hooks: hookSource([]) }, ctx);
    const before = await getDbChangeCount(db.database);
    await inCtx(ctx, () =>
      withTransaction(async () => {
        const outer = currentSession();
        await repo.insert("product_groups", { name: "a" });
        await withTransaction(async () => {
          expect(currentSession()).toBe(outer);
          await repo.insert("product_groups", { name: "b" });
          expect(await repo.count("product_groups")).toBe(2);
        });
        expect(inTransaction()).toBe(true);
      }),
    );
    expect(inTransaction()).toBe(false);
    expect(await repo.count("product_groups")).toBe(2);
    expect(await getDbChangeCount(db.database)).toBe(before + 1);

    await expect(
      withTransaction(async () => {
        await repo.insert("product_groups", { name: "c" });
        await withTransaction(() => repo.insert("product_groups", { name: "d" }));
        throw new Error("outer fails");
      }),
    ).rejects.toThrow("outer fails");
    expect(await repo.count("product_groups")).toBe(2);

    // No savepoints: an inner failure the caller catches keeps the inner writes.
    await withTransaction(async () => {
      await withTransaction(async () => {
        await repo.insert("product_groups", { name: "e" });
        throw new Error("inner fails");
      }).catch(() => undefined);
    });
    expect(await repo.count("product_groups", { name: "e" })).toBe(1);
  });

  it("bumps the DB-changed time exactly once per committed write transaction", async () => {
    const ctx = db.context({ clock: createFixedClock("2026-02-01 10:00:00") });
    const repo = db.repository({ hooks: hookSource([]) }, ctx);
    const count = () => getDbChangeCount(db.database);
    const start = await count();

    await inCtx(ctx, () =>
      withTransaction(async () => {
        await repo.insert("product_groups", { name: "a" });
        await repo.update("product_groups", {}, { description: "x" });
        await repo.insert("locations", { name: "l" });
      }),
    );
    expect(await count()).toBe(start + 1);
    expect(await getDbChangedTime(db.database, ctx.clock)).toBe("2026-02-01 10:00:00");

    await inCtx(ctx, () => repo.insert("product_groups", { name: "b" }));
    expect(await count()).toBe(start + 2);

    await withTransaction(() => repo.find("product_groups"));
    expect(await repo.update("product_groups", { id: 999 }, { name: "z" })).toBe(0);
    await expect(
      withTransaction(async () => {
        await repo.insert("product_groups", { name: "c" });
        throw new Error("rollback");
      }),
    ).rejects.toThrow("rollback");
    expect(await count()).toBe(start + 2);

    await setDbChangedTime(db.database, "2026-03-01 08:00:00");
    expect(await getDbChangedTime(db.database, ctx.clock)).toBe("2026-03-01 08:00:00");
  });

  it("runs afterCommit callbacks after the commit and drops them on rollback", async () => {
    const repo = db.repository({ hooks: hookSource([]) });
    const calls: string[] = [];
    await withTransaction(async () => {
      afterCommit(() => {
        calls.push("committed");
      });
      await repo.insert("product_groups", { name: "a" });
      expect(calls).toEqual([]);
    });
    expect(calls).toEqual(["committed"]);

    await withTransaction(async () => {
      afterCommit(() => {
        calls.push("rolled back");
      });
      throw new Error("x");
    }).catch(() => undefined);
    expect(calls).toEqual(["committed"]);

    const hooked = db.repository({
      hooks: hookSource([
        hook("notify", "product_groups", "AFTER", "INSERT", (ctx, NEW) => {
          ctx.afterCommit(async () => {
            // Runs after the statement's own transaction committed: the row is visible.
            const stored = await createRepository(db.context()).findById(
              "product_groups",
              NEW?.id as number,
            );
            calls.push(`hook ${String(stored?.name)}`);
          });
          return Promise.resolve();
        }),
      ]),
    });
    await hooked.insert("product_groups", { name: "b" });
    expect(calls).toEqual(["committed", "hook b"]);

    await new Promise<void>((resolve) => {
      afterCommit(() => {
        calls.push("outside");
        resolve();
      });
    });
    expect(calls).toEqual(["committed", "hook b", "outside"]);
  });
});

describe("default repository", () => {
  it("uses the request context's database and the registry hooks", async () => {
    const ctx = db.context();
    const id = await inCtx(ctx, () => repository.insert("product_groups", { name: "via ctx" }));
    expect(await db.repository().findById("product_groups", id)).toMatchObject({
      name: "via ctx",
    });
    const updated = await inCtx(ctx, () =>
      repository.update("product_groups", { id }, { description: "d" }),
    );
    expect(updated).toBe(1);
    expect(await inCtx(ctx, () => repository.delete("product_groups", { id }))).toBe(1);
  });
});

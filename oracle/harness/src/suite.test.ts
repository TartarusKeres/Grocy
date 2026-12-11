import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { recordScenarios, verifyScenarios } from "./suite.ts";
import type { Target } from "./targets.ts";

/** A tiny stand-in for Grocy, so the record/verify cycle can be tested without PHP. */
class FakeApp {
  server!: Server;
  baseUrl = "";
  things: Array<{ id: number; name: string; row_created_timestamp: string }> = [];
  now = "";
  /** Behaviour switches for negative tests. */
  variant: "legacy" | "reordered" | "wrong-type" = "legacy";
  resets = 0;

  async start(): Promise<void> {
    this.server = createServer((req, res) => void this.handle(req, res));
    await new Promise<void>((r) => this.server.listen(0, "127.0.0.1", r));
    this.baseUrl = `http://127.0.0.1:${(this.server.address() as AddressInfo).port}`;
  }

  reset(now: string): void {
    this.resets++;
    this.now = now;
    this.things = [{ id: 1, name: "Fixture thing", row_created_timestamp: "2025-01-01 00:00:00" }];
  }

  private json(res: ServerResponse, status: number, body?: unknown): void {
    res.writeHead(status, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    });
    res.end(body === undefined ? "" : JSON.stringify(body));
  }

  private async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? "/", this.baseUrl);
    let raw = "";
    for await (const chunk of req) raw += chunk;

    if (req.method === "POST" && url.pathname === "/login") {
      const form = new URLSearchParams(raw);
      const ok = form.get("username") === "admin" && form.get("password") === "admin";
      res.writeHead(302, {
        Location: ok ? "/" : "/login?invalid=true",
        ...(ok ? { "Set-Cookie": "sess=s3cr3t; path=/; HttpOnly" } : {}),
      });
      res.end();
      return;
    }

    const key = req.headers["grocy-api-key"] ?? url.searchParams.get("GROCY-API-KEY");
    const viaCookie = (req.headers.cookie ?? "").includes("sess=s3cr3t");
    if (key !== "k-123" && !viaCookie) {
      res.writeHead(401, { "Content-Type": "text/html; charset=UTF-8" });
      res.end();
      return;
    }

    if (url.pathname === "/api/whoami") {
      return this.json(res, 200, { user: "admin", via: viaCookie ? "session" : "key" });
    }
    if (url.pathname === "/api/link") {
      return this.json(res, 200, { url: `${this.baseUrl}/api/calendar/ical?secret=abc` });
    }
    if (url.pathname === "/api/objects/things" && req.method === "POST") {
      const body = JSON.parse(raw) as { name: string };
      const id = this.things.length + 1;
      this.things.push({ id, name: body.name, row_created_timestamp: this.now });
      return this.json(res, 200, {
        created_object_id: this.variant === "wrong-type" ? id : String(id),
      });
    }
    if (url.pathname === "/api/objects/things" && req.method === "GET") {
      const list = this.variant === "reordered" ? [...this.things].reverse() : this.things;
      return this.json(res, 200, list);
    }
    const m = /^\/api\/objects\/things\/(\d+)$/.exec(url.pathname);
    if (m) {
      const thing = this.things.find((t) => t.id === Number(m[1]));
      if (req.method === "DELETE" && thing) {
        this.things = this.things.filter((t) => t !== thing);
        return this.json(res, 204);
      }
      return thing
        ? this.json(res, 200, thing)
        : this.json(res, 404, { error_message: "Object not found" });
    }
    return this.json(res, 400, { error_message: "Unknown route" });
  }
}

const SCENARIO = `
name: things round trip
fixture: tiny
now: "2026-01-15 12:00:00"
steps:
  - name: create
    method: POST
    path: /api/objects/things
    body: { name: "New thing" }
    expect: { status: 200 }
    capture: { thingId: $.created_object_id }
  - name: read
    method: GET
    path: /api/objects/things/\${thingId}
  - name: list
    method: GET
    path: /api/objects/things
  - name: unauthenticated
    method: GET
    path: /api/whoami
    auth: none
    expect: { status: 401 }
  - name: key as query parameter
    method: GET
    path: /api/whoami
    auth: { in: query }
  - name: session login
    method: GET
    path: /api/whoami
    auth: { user: admin, password: admin }
  - name: link with secret
    method: GET
    path: /api/link
afterState:
  - things
`;

describe("record and verify", () => {
  const app = new FakeApp();
  let dir = "";
  let scenarioFile = "";
  let goldenDir = "";
  const target: Target = {
    name: "fake",
    reset: async (req) => {
      app.reset(req.now);
      return { baseUrl: app.baseUrl, apiKey: "k-123" };
    },
    dispose: async () => {},
  };

  beforeAll(async () => {
    await app.start();
    dir = await mkdtemp(path.join(tmpdir(), "harness-test-"));
    scenarioFile = path.join(dir, "things.yaml");
    goldenDir = path.join(dir, "golden");
    await writeFile(scenarioFile, SCENARIO);
  });

  afterAll(async () => {
    app.server.close();
    await rm(dir, { recursive: true, force: true });
  });

  it("records a golden file with masked volatile values", async () => {
    app.variant = "legacy";
    const [outcome] = await recordScenarios([scenarioFile], target, { goldenDir });
    expect(outcome?.problems).toEqual([]);
    expect(outcome?.ok).toBe(true);
    const golden = JSON.parse(await readFile(path.join(goldenDir, "things.json"), "utf8"));
    expect(golden.steps.map((s: { response: { status: number } }) => s.response.status)).toEqual([
      200, 200, 200, 401, 200, 200, 200,
    ]);
    expect(golden.steps[1].request.url).toBe("/api/objects/things/2");
    expect(golden.steps[1].response.body.value.row_created_timestamp).toBe(
      "<created-during-scenario>",
    );
    expect(golden.steps[2].response.body.value[0].row_created_timestamp).toBe(
      "2025-01-01 00:00:00",
    );
    expect(golden.steps[4].response.body.value).toEqual({ user: "admin", via: "key" });
    expect(golden.steps[5].response.body.value).toEqual({ user: "admin", via: "session" });
    expect(golden.steps[6].response.body.value.url).toBe(
      "<base-url>/api/calendar/ical?secret=<masked>",
    );
    expect(golden.steps[3].response.headers).toEqual({ "content-type": "text/html" });
    expect(golden.afterState.things.body.value).toHaveLength(2);
    expect(JSON.stringify(golden)).not.toContain("k-123");
  });

  it("verifies the same behaviour without differences", async () => {
    app.variant = "legacy";
    const [outcome] = await verifyScenarios([scenarioFile], target, { goldenDir });
    expect(outcome?.diffs).toEqual([]);
    expect(outcome?.ok).toBe(true);
  });

  it("reports order and type differences", async () => {
    app.variant = "reordered";
    const [reordered] = await verifyScenarios([scenarioFile], target, { goldenDir });
    expect(reordered?.ok).toBe(false);
    expect(reordered?.diffs.map((d) => d.path)).toContain("steps[2].body[0].id");
    expect(reordered?.diffs.map((d) => d.path)).toContain("afterState['things'].body[0].id");

    app.variant = "wrong-type";
    const [wrongType] = await verifyScenarios([scenarioFile], target, { goldenDir });
    expect(wrongType?.diffs).toContainEqual({
      path: "steps[0].body.created_object_id",
      kind: "type",
      expected: "2",
      actual: 2,
    });
  });

  it("refuses stale golden files and records nothing when an expectation fails", async () => {
    app.variant = "legacy";
    await writeFile(scenarioFile, `${SCENARIO}\n# changed\n`);
    const [stale] = await verifyScenarios([scenarioFile], target, { goldenDir });
    expect(stale?.problems[0]).toMatch(/stale/);
    const [allowed] = await verifyScenarios([scenarioFile], target, {
      goldenDir,
      allowStale: true,
    });
    expect(allowed?.ok).toBe(true);

    const broken = SCENARIO.replace("expect: { status: 401 }", "expect: { status: 200 }");
    await writeFile(scenarioFile, broken);
    const before = await readFile(path.join(goldenDir, "things.json"), "utf8");
    const [rec] = await recordScenarios([scenarioFile], target, { goldenDir });
    expect(rec?.ok).toBe(false);
    expect(rec?.problems[0]).toMatch(/#4 unauthenticated: expected status 200, got 401/);
    expect(await readFile(path.join(goldenDir, "things.json"), "utf8")).toBe(before);
  });
});

import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildUrl, CookieJar } from "./http.ts";
import { GOLDEN_DIR, goldenPathFor, SCENARIOS_DIR } from "./paths.ts";
import { DEFAULT_NOW, parseScenario } from "./scenario.ts";
import { parseKeyValues } from "./targets.ts";
import { substitute, substituteString } from "./vars.ts";

describe("vars", () => {
  const vars = { id: 3, name: "Pantry", obj: { a: 1 } };
  it("keeps the type of whole-string references and inserts text otherwise", () => {
    expect(substitute({ product_id: "${id}", note: "id ${id} at ${name}" }, vars)).toEqual({
      product_id: 3,
      note: "id 3 at Pantry",
    });
    expect(substituteString("/x/${obj}", vars)).toBe('/x/{"a":1}');
  });
  it("supports $${ as an escape and rejects unknown variables", () => {
    expect(substituteString("$${id}", vars)).toBe("${id}");
    expect(() => substituteString("${nope}", vars)).toThrow(/Unknown variable \$\{nope\}/);
  });
});

describe("http helpers", () => {
  it("builds URLs with repeated query parameters", () => {
    expect(buildUrl("http://h:1/", "/api/x?a=1", { "query[]": ["a=1", "b<2"], limit: 5 })).toBe(
      "http://h:1/api/x?a=1&query%5B%5D=a%3D1&query%5B%5D=b%3C2&limit=5",
    );
    expect(buildUrl("http://h:1", "/api/x")).toBe("http://h:1/api/x");
  });

  it("keeps and expires cookies", () => {
    const jar = new CookieJar();
    jar.store([
      "s=abc; path=/; HttpOnly",
      "r=deleted; expires=Thu, 01 Jan 1970 00:00:01 GMT; Max-Age=0",
    ]);
    expect(jar.header()).toBe("s=abc");
    jar.store(["s=; Max-Age=0"]);
    expect(jar.header()).toBeNull();
  });
});

describe("targets", () => {
  it("parses KEY=VALUE output, including bash %q quoting", () => {
    const out =
      "noise\nORACLE_BASE_URL=http://127.0.0.1:8111\nORACLE_DATA_DIR=/a\\ b\nX=$'a\\tb'\n";
    expect(parseKeyValues(out)).toEqual({
      ORACLE_BASE_URL: "http://127.0.0.1:8111",
      ORACLE_DATA_DIR: "/a b",
      X: "a\tb",
    });
  });
});

describe("paths", () => {
  it("maps scenarios to golden files", () => {
    expect(goldenPathFor(path.join(SCENARIOS_DIR, "stock", "consume.yaml"))).toBe(
      path.join(GOLDEN_DIR, "stock", "consume.json"),
    );
    expect(goldenPathFor("/elsewhere/a.yml", "/g")).toBe("/g/a.json");
    expect(() => goldenPathFor("/elsewhere/a.yml")).toThrow(/--golden-dir/);
  });
});

describe("scenario schema", () => {
  it("applies defaults", () => {
    const s = parseScenario(
      "fixture: _fresh\nsteps:\n  - method: get\n    path: /api/system/info\n",
    );
    expect(s.now).toBe(DEFAULT_NOW);
    expect(s.auth).toBe("default");
    expect(s.steps[0]?.method).toBe("GET");
  });

  it("reports invalid scenarios with their location", () => {
    expect(() => parseScenario("fixture: x\nsteps: []\n", "a.yaml")).toThrow(
      /a.yaml: invalid scenario/,
    );
    expect(() =>
      parseScenario("fixture: x\nsteps:\n  - method: GET\n    path: /a\n    mask: ['nope']\n"),
    ).toThrow(/steps.0.mask.0: invalid JSONPath/);
    expect(() =>
      parseScenario(
        "fixture: x\nsteps:\n  - method: GET\n    path: /a\n    body: {}\n    rawBody: x\n",
      ),
    ).toThrow(/only one of body/);
    expect(() =>
      parseScenario("fixture: x\nunknown: 1\nsteps:\n  - {method: GET, path: /a}\n"),
    ).toThrow(/unknown/i);
  });

  it("accepts all auth forms", () => {
    const s = parseScenario(
      [
        "fixture: x",
        "auth: none",
        "steps:",
        "  - {method: GET, path: /a, auth: default}",
        "  - {method: GET, path: /a, auth: {in: query}}",
        "  - {method: GET, path: /a, auth: {apiKey: wrong}}",
        "  - {method: GET, path: /a, auth: {user: admin, password: admin}}",
      ].join("\n"),
    );
    expect(s.steps.map((st) => st.auth)).toEqual([
      "default",
      { apiKey: "${apiKey}", in: "query" },
      { apiKey: "wrong", in: "header" },
      { user: "admin", password: "admin" },
    ]);
  });
});

/**
 * P1-02: generates the legacy schema metadata, the three registries and a stub for every file
 * that a later work package owns, from migration-plan/reference/*.md and legacy-schema.sql.
 *
 * Kept for reference. Never re-run it after other WPs have started: it refuses to overwrite a
 * file whose content differs from what it would generate, unless `--force` is given.
 *
 *   pnpm exec tsx scripts/create-stubs.ts            # write missing files, verify existing ones
 *   pnpm exec tsx scripts/create-stubs.ts --check    # only verify every inventory row has its file
 *                                                    # with the right "Owner WP:" header
 *
 * Output is formatted with the project's Prettier config before it is compared or written.
 */
import fs from "node:fs";
import path from "node:path";

import Database from "better-sqlite3";
import * as prettier from "prettier";

const WEB = path.resolve(import.meta.dirname, "..");
const REPO = path.resolve(WEB, "..");
const REFERENCE = path.join(REPO, "migration-plan", "reference");
const SRC = path.join(WEB, "src");
const APP = path.join(SRC, "app");

const args = new Set(process.argv.slice(2));
const FORCE = args.has("--force");
const CHECK_ONLY = args.has("--check");

// ---------------------------------------------------------------------------
// Markdown inventories
// ---------------------------------------------------------------------------

/** Rows of the first Markdown table in `file` whose header contains `firstHeader`. */
function readTable(file: string, firstHeader: string): string[][] {
  const lines = fs.readFileSync(path.join(REFERENCE, file), "utf8").split("\n");
  const rows: string[][] = [];
  let inTable = false;
  for (const line of lines) {
    if (!line.startsWith("|")) {
      if (inTable) break;
      continue;
    }
    const cells = line
      .slice(1, line.endsWith("|") ? -1 : undefined)
      .split("|")
      .map((c) => c.trim());
    if (!inTable) {
      inTable = cells[0] === firstHeader;
      continue;
    }
    if (/^-+$/.test(cells[0] ?? "")) continue;
    rows.push(cells);
  }
  if (rows.length === 0) throw new Error(`No table "${firstHeader}" in ${file}`);
  return rows;
}

const code = (cell: string | undefined): string => (cell ?? "").replace(/`/g, "").trim();

function ownerOf(cell: string | undefined): string {
  const match = /\[((?:P\d-\d{2}[a-z]?)|(?:FIX-\d{3})|(?:ADD-\d{3}))\]/.exec(cell ?? "");
  if (!match?.[1]) throw new Error(`No owner WP in cell: ${cell}`);
  return match[1];
}

interface TableRef {
  name: string;
  owner: string;
  lastCreate: string;
}
interface ViewRef {
  name: string;
  owner: string;
  finalDef: string;
  exposed: boolean;
}
interface TriggerRef {
  table: string;
  name: string;
  timing: "BEFORE" | "AFTER" | "INSTEAD OF";
  event: "INSERT" | "UPDATE" | "DELETE";
  fireOrder: number;
  hasWhen: boolean;
  raises: boolean;
  finalDef: string;
  owner: string;
}
interface ApiRef {
  method: string;
  path: string;
  handler: string;
  permissions: string;
  file: string;
  owner: string;
}
interface UiRef {
  method: string;
  path: string;
  handler: string;
  view: string;
  js: string;
  file: string;
  owner: string;
}

const tableRefs: TableRef[] = readTable("db-tables.md", "Table").map((c) => ({
  name: code(c[0]),
  owner: ownerOf(c[3]),
  lastCreate: code(c[4]),
}));
const viewRefs: ViewRef[] = readTable("db-views.md", "View").map((c) => ({
  name: code(c[0]),
  owner: ownerOf(c[7]),
  finalDef: code(c[6]),
  exposed: c[4] === "yes",
}));
const triggerRefs: TriggerRef[] = readTable("db-triggers.md", "Table").map((c) => ({
  table: code(c[0]),
  name: code(c[1]),
  timing: c[2] as TriggerRef["timing"],
  event: c[3] as TriggerRef["event"],
  fireOrder: Number((c[4] ?? "").split("/")[0]),
  hasWhen: c[5] === "yes",
  raises: c[6] === "yes",
  finalDef: code(c[8]),
  owner: ownerOf(c[9]),
}));
const apiRefs: ApiRef[] = readTable("api-endpoints.md", "Method").map((c) => ({
  method: code(c[0]),
  path: code(c[1]),
  handler: code(c[2]),
  permissions: c[3] ?? "",
  file: code(c[4]),
  owner: ownerOf(c[5]),
}));
const uiRefs: UiRef[] = readTable("ui-routes.md", "Method").map((c) => ({
  method: code(c[0]),
  path: code(c[1]),
  handler: code(c[2]),
  view: code(c[3]),
  js: code(c[4]),
  file: code(c[5]),
  owner: ownerOf(c[6]),
}));

// ---------------------------------------------------------------------------
// Legacy schema (final DDL replayed into an in-memory SQLite database)
// ---------------------------------------------------------------------------

interface Column {
  name: string;
  type: string;
  notNull: boolean;
  defaultSql: string | null;
  primaryKey: boolean;
}

function loadSchema() {
  const db = new Database(":memory:");
  // Same functions as services/DatabaseService.php (no-op stubs: only needed to prepare the SQL).
  for (const fn of ["grocy_user_setting", "regexp", "ceil"]) {
    db.function(fn, { varargs: true }, () => null);
  }
  const sql = fs.readFileSync(path.join(REFERENCE, "legacy-schema.sql"), "utf8");
  const statements = sql.split(/^(?=CREATE )/m).filter((s) => s.startsWith("CREATE "));
  const of = (re: RegExp) => statements.filter((s) => re.test(s));
  for (const s of of(/^CREATE TABLE (?!sqlite_sequence)/)) db.exec(s);
  // Views depend on each other; the dump is alphabetical, so create them in passes.
  let pending = of(/^CREATE VIEW/);
  while (pending.length > 0) {
    const failed = pending.filter((s) => {
      try {
        db.exec(s);
        return false;
      } catch {
        return true;
      }
    });
    if (failed.length === pending.length) throw new Error("Cannot create views: " + failed[0]);
    pending = failed;
  }
  for (const s of of(/^CREATE (UNIQUE )?INDEX|^CREATE TRIGGER/)) db.exec(s);

  const master = db
    .prepare(
      "SELECT type, name, tbl_name AS tbl, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'",
    )
    .all() as { type: string; name: string; tbl: string; sql: string | null }[];
  const columns = (name: string): Column[] =>
    (
      db.prepare(`PRAGMA table_info("${name}")`).all() as {
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
        pk: number;
      }[]
    ).map((c) => ({
      name: c.name,
      type: c.type,
      notNull: c.notnull === 1,
      defaultSql: c.dflt_value,
      primaryKey: c.pk > 0,
    }));
  const sqlOf = (type: string, name: string): string => {
    const row = master.find((m) => m.type === type && m.name === name);
    if (!row?.sql) throw new Error(`No ${type} ${name} in legacy-schema.sql`);
    return row.sql;
  };
  return { master, columns, sqlOf };
}

const schema = loadSchema();
const tableNames = schema.master
  .filter((m) => m.type === "table")
  .map((m) => m.name)
  .sort();
const viewNames = schema.master
  .filter((m) => m.type === "view")
  .map((m) => m.name)
  .sort();

function assertSameSet(what: string, actual: string[], expected: string[]) {
  const a = [...actual].sort().join(",");
  const e = [...expected].sort().join(",");
  if (a !== e)
    throw new Error(`${what}: inventory and schema differ\n  schema: ${e}\n  inventory: ${a}`);
}
assertSameSet(
  "tables",
  tableRefs.map((t) => t.name),
  tableNames,
);
assertSameSet(
  "views",
  viewRefs.map((v) => v.name),
  viewNames,
);
assertSameSet(
  "triggers",
  triggerRefs.map((t) => t.name),
  schema.master.filter((m) => m.type === "trigger").map((m) => m.name),
);
for (const t of triggerRefs) {
  const tbl = schema.master.find((m) => m.type === "trigger" && m.name === t.name)?.tbl;
  if (tbl !== t.table) throw new Error(`Trigger ${t.name}: table ${tbl} vs inventory ${t.table}`);
}

// ---------------------------------------------------------------------------
// Output helpers
// ---------------------------------------------------------------------------

const written: string[] = [];
const unchanged: string[] = [];
const conflicts: string[] = [];

async function emit(file: string, raw: string) {
  const rel = path.relative(WEB, file);
  const options = (await prettier.resolveConfig(file)) ?? {};
  const content = await prettier.format(raw, { ...options, filepath: file });
  if (fs.existsSync(file)) {
    if (fs.readFileSync(file, "utf8") === content) {
      unchanged.push(rel);
      return;
    }
    if (!FORCE) {
      conflicts.push(rel);
      return;
    }
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  written.push(rel);
}

const pascal = (s: string) =>
  s
    .split(/_+/)
    .filter(Boolean)
    .map((p) => p[0]!.toUpperCase() + p.slice(1))
    .join("");

/** Line comments holding legacy SQL (the reviewable spec of a read model or hook). */
function sqlComment(sql: string): string {
  const body = sql
    .replace(/\t/g, "  ")
    .split("\n")
    .map((l) => `// ${l}`.trimEnd())
    .join("\n");
  return `// Legacy SQL (migration-plan/reference/legacy-schema.sql):\n//\n${body}`;
}

/** A property key: quoted unless it is a plain identifier (one view has a column named \`-1\`). */
const key = (name: string) => (/^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name));

function tsType(sqlType: string): "number" | "string" | "SqlValue" {
  const t = sqlType.toUpperCase();
  if (/INT|REAL|DECIMAL|NUMERIC|FLOAT|DOUBLE/.test(t)) return "number";
  if (/TEXT|DATE|CHAR|CLOB/.test(t)) return "string";
  return "SqlValue";
}

const STUB_MARKER = (wp: string) => `Not implemented (WP ${wp})`;

// ---------------------------------------------------------------------------
// 1. Contracts: generated legacy schema metadata
// ---------------------------------------------------------------------------

function genLegacySchema(): string {
  const out: string[] = [];
  out.push(`import "server-only";

import type { SqlValue } from "./query";
import type { ColumnSchema, TriggerSchema } from "./schema-types";

/*
 * GENERATED by scripts/create-stubs.ts (P1-02) from migration-plan/reference/legacy-schema.sql
 * (the final SQLite schema after all legacy migrations) and reference/db-triggers.md.
 * Frozen after GATE-1: correct it only through a FIX WP.
 */

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

/** The 36 legacy tables (= MongoDB collections, ADR-002). */
export const TABLE_NAMES = [${tableNames.map((t) => `"${t}"`).join(", ")}] as const;

/** A legacy table name. */
export type TableName = (typeof TABLE_NAMES)[number];
`);

  const required: string[] = [];
  for (const t of tableNames) {
    const cols = schema.columns(t);
    out.push(`/** A row of \`${t}\` (legacy column order). */`);
    out.push(`export interface ${pascal(t)}Row {`);
    for (const c of cols) {
      const doc = [
        c.type,
        c.notNull ? "NOT NULL" : "",
        c.defaultSql ? `DEFAULT ${c.defaultSql}` : "",
      ]
        .filter(Boolean)
        .join(" ");
      const type = tsType(c.type);
      out.push(`  /** \`${doc.replace(/\*\//g, "* /")}\` */`);
      out.push(`  ${key(c.name)}: ${type}${c.notNull || c.primaryKey ? "" : " | null"};`);
    }
    out.push("}\n");
    const req = cols.filter((c) => c.notNull && c.defaultSql === null && !c.primaryKey);
    required.push(
      `  readonly ${t}: ${req.length ? req.map((c) => `"${c.name}"`).join(" | ") : "never"};`,
    );
  }

  out.push(`/** Row type per table. */
export interface TableRows {
${tableNames.map((t) => `  readonly ${t}: ${pascal(t)}Row;`).join("\n")}
}

/** The row type of table \`T\`. */
export type TableRow<T extends TableName> = TableRows[T];

/** Columns that are \`NOT NULL\` without a \`DEFAULT\`: required on insert. */
export interface TableRequiredColumns {
${required.join("\n")}
}

/** Column metadata of every table (\`PRAGMA table_info\`), in legacy column order. */
export const TABLE_SCHEMA: { readonly [T in TableName]: readonly ColumnSchema[] } = {
${tableNames
  .map(
    (t) =>
      `  ${t}: [\n${schema
        .columns(t)
        .map(
          (c) =>
            `    { name: "${c.name}", type: "${c.type}", notNull: ${c.notNull}, defaultSql: ${JSON.stringify(c.defaultSql)}, primaryKey: ${c.primaryKey} },`,
        )
        .join("\n")}\n  ],`,
  )
  .join("\n")}
};

// ---------------------------------------------------------------------------
// Views
// ---------------------------------------------------------------------------

/** The 45 legacy views (= read models, ADR-004). */
export const VIEW_NAMES = [${viewNames.map((v) => `"${v}"`).join(", ")}] as const;

/** A legacy view name. */
export type ViewName = (typeof VIEW_NAMES)[number];
`);

  out.push(`/**
 * Row type per view, approximated from the declared types SQLite reports (\`number\`/\`string\` for
 * plain column references, \`SqlValue\` for computed columns; everything nullable). A read model
 * may declare a more precise row type of its own.
 */
export interface ViewRows {`);
  for (const v of viewNames) {
    out.push(`  readonly ${v}: {`);
    for (const c of schema.columns(v))
      out.push(
        `    ${key(c.name)}: ${tsType(c.type) === "SqlValue" ? "SqlValue" : `${tsType(c.type)} | null`};`,
      );
    out.push("  };");
  }
  out.push(`}

/** The (approximate) row type of view \`V\`. */
export type ViewRow<V extends ViewName> = ViewRows[V];

/** Column metadata of every view, in legacy column order. */
export const VIEW_SCHEMA: { readonly [V in ViewName]: readonly ColumnSchema[] } = {
${viewNames
  .map(
    (v) =>
      `  ${v}: [\n${schema
        .columns(v)
        .map(
          (c) =>
            `    { name: "${c.name}", type: "${c.type}", notNull: false, defaultSql: null, primaryKey: false },`,
        )
        .join("\n")}\n  ],`,
  )
  .join("\n")}
};

/** Views with INSTEAD OF triggers (legacy PHP writes through them). */
export const INSTEAD_OF_VIEW_NAMES = [${[...new Set(triggerRefs.filter((t) => t.timing === "INSTEAD OF").map((t) => `"${t.table}"`))].join(", ")}] as const;

/** A view that can be written through its INSTEAD OF triggers. */
export type InsteadOfViewName = (typeof INSTEAD_OF_VIEW_NAMES)[number];

// ---------------------------------------------------------------------------
// Triggers
// ---------------------------------------------------------------------------

/**
 * The 58 legacy triggers in SQLite firing order: sorted by table, timing, event, then
 * \`fireOrder\` (reference/db-triggers.md). The hook registry must follow this order.
 */
export const TRIGGER_SCHEMA: readonly TriggerSchema[] = [
${sortedTriggers()
  .map(
    (t) =>
      `  { name: "${t.name}", table: "${t.table}", timing: "${t.timing}", event: "${t.event}", fireOrder: ${t.fireOrder}, hasWhen: ${t.hasWhen}, raises: ${t.raises} },`,
  )
  .join("\n")}
];
`);
  return out.join("\n");
}

function sortedTriggers(): TriggerRef[] {
  const timingOrder = { BEFORE: 0, "INSTEAD OF": 1, AFTER: 2 } as const;
  const eventOrder = { INSERT: 0, UPDATE: 1, DELETE: 2 } as const;
  return [...triggerRefs].sort(
    (a, b) =>
      a.table.localeCompare(b.table) ||
      timingOrder[a.timing] - timingOrder[b.timing] ||
      eventOrder[a.event] - eventOrder[b.event] ||
      a.fireOrder - b.fireOrder,
  );
}

// ---------------------------------------------------------------------------
// 2. Models, read models, hooks + registries
// ---------------------------------------------------------------------------

function genModelStub(t: TableRef): string {
  return `// Owner WP: ${t.owner}
// Legacy table \`${t.name}\` (last CREATE in migrations/${t.lastCreate}); columns: TABLE_SCHEMA.${t.name} in
// @/server/contracts/legacy-schema, full DDL in migration-plan/reference/legacy-schema.sql.
// Stub created by P1-02: ${STUB_MARKER(t.owner)}
import "server-only";

import type { LegacyModel } from "@/server/contracts";
import { stubModel } from "@/server/contracts/stubs";

export const ${t.name}: LegacyModel<"${t.name}"> = stubModel("${t.name}", "${t.owner}");
`;
}

function genReadModelStub(v: ViewRef): string {
  return `// Owner WP: ${v.owner}
// Legacy view \`${v.name}\` (final definition in migrations/${v.finalDef})${v.exposed ? "; exposed via /api/objects" : ""}.
// Stub created by P1-02: ${STUB_MARKER(v.owner)}
import "server-only";

import type { ReadModel, ViewRow } from "@/server/contracts";
import { stubReadModel } from "@/server/contracts/stubs";

${sqlComment(schema.sqlOf("view", v.name))}

export const ${v.name}: ReadModel<ViewRow<"${v.name}">> = stubReadModel("${v.name}", "${v.owner}");
`;
}

function genHookStub(t: TriggerRef): string {
  return `// Owner WP: ${t.owner}
// Legacy trigger \`${t.name}\` on \`${t.table}\`: ${t.timing} ${t.event}, fire order ${t.fireOrder}${t.hasWhen ? ", has WHEN clause" : ""}${t.raises ? ", RAISE(ABORT)" : ""} (final definition in migrations/${t.finalDef}).
// Stub created by P1-02: ${STUB_MARKER(t.owner)}
import "server-only";

import type { TriggerHook } from "@/server/contracts";
import { stubHook } from "@/server/contracts/stubs";

${sqlComment(schema.sqlOf("trigger", t.name))}

export const ${t.name}: TriggerHook<"${t.table}", "${t.event}"> = stubHook(
  { name: "${t.name}", table: "${t.table}", timing: "${t.timing}", event: "${t.event}" },
  "${t.owner}",
);
`;
}

function genModelRegistry(): string {
  return `import "server-only";

import type { ModelRegistry, TableName } from "@/server/contracts";

${tableNames.map((t) => `import { ${t} } from "./${t}";`).join("\n")}

/**
 * All 36 legacy tables → Mongoose models (P1-05, P1-06). Only \`src/server/db/**\`,
 * \`readmodels/**\` and \`hooks/**\` may import models (lint rule); everything else goes through the
 * repository.
 */
export const models: ModelRegistry = {
${tableNames.map((t) => `  ${t},`).join("\n")}
};

/** The model of \`table\`. */
export function getModel<T extends TableName>(table: T): ModelRegistry[T] {
  return models[table];
}
`;
}

function genReadModelRegistry(): string {
  return `import "server-only";

import type { ReadModel, ViewName } from "@/server/contracts";

${viewNames.map((v) => `import { ${v} } from "./${v}";`).join("\n")}

/** All 45 legacy views → read models (ADR-004), keyed by view name. */
export const readModels = {
${viewNames.map((v) => `  ${v},`).join("\n")}
} as const satisfies { readonly [V in ViewName]: ReadModel<object> };

/** The read model of \`view\`, for generic consumers (\`/api/objects\`, parity tests). */
export function getReadModel(view: ViewName): ReadModel<object> {
  return readModels[view];
}
`;
}

function genHookRegistry(): string {
  const ordered = sortedTriggers();
  return `import "server-only";

import type { AnyTriggerHook, TriggerEvent, TriggerTiming, WriteTarget } from "@/server/contracts";

${ordered.map((t) => `import { ${t.name} } from "./${t.table}/${t.name}";`).join("\n")}

/**
 * All 58 hooks in SQLite firing order (reference/db-triggers.md, \`TRIGGER_SCHEMA\`): grouped by
 * table, timing and event; within a group the most recently created legacy trigger comes first.
 * The repository (P1-04) runs them in this order.
 */
export const hooks: readonly AnyTriggerHook[] = [
${ordered.map((t) => `  ${t.name},`).join("\n")}
];

const byKey = new Map<string, AnyTriggerHook[]>();
for (const hook of hooks) {
  const key = \`\${hook.table}|\${hook.timing}|\${hook.event}\`;
  const list = byKey.get(key) ?? [];
  list.push(hook);
  byKey.set(key, list);
}

/** The hooks of one table, timing and event, in firing order (empty if there are none). */
export function hooksFor(
  table: WriteTarget,
  timing: TriggerTiming,
  event: TriggerEvent,
): readonly AnyTriggerHook[] {
  return byKey.get(\`\${table}|\${timing}|\${event}\`) ?? [];
}
`;
}

// ---------------------------------------------------------------------------
// 3. Route handlers and pages
// ---------------------------------------------------------------------------

function genApiStub(file: string, refs: ApiRef[]): string {
  const owners = [...new Set(refs.map((r) => r.owner))];
  if (owners.length !== 1) throw new Error(`${file}: several owners ${owners.join(",")}`);
  const owner = owners[0]!;
  const methods = [...new Set(refs.map((r) => r.method))];
  const lines = refs.map(
    (r) =>
      `//   ${r.method} ${r.path} -> ${r.handler} (permissions: ${r.permissions.replace(/`/g, "")})`,
  );
  return `// Owner WP: ${owner}
// Legacy operations (reference/api-endpoints.md):
${lines.join("\n")}
// Stub created by P1-02: ${STUB_MARKER(owner)}
import { stubApiRoute } from "@/server/contracts/stubs";

export const { ${[...methods, "OPTIONS"].join(", ")} } = stubApiRoute("${owner}", [${methods.map((m) => `"${m}"`).join(", ")}]);
`;
}

function genNotFoundApiStub(): string {
  return `// Owner WP: P1-08
// Fallback for unknown /api paths. Verify the legacy answer with the oracle: api-endpoints.md says
// JSON 404, notes/ALL__P0-03__contract-harness-ready.md says 200 with an empty body.
// Stub created by P1-02: ${STUB_MARKER("P1-08")}
import { stubApiRoute } from "@/server/contracts/stubs";

export const { GET, POST, PUT, DELETE, OPTIONS } = stubApiRoute("P1-08", ["GET", "POST", "PUT", "DELETE"]);
`;
}

function uiHeader(refs: UiRef[]): { owner: string; header: string } {
  const owners = [...new Set(refs.map((r) => r.owner))];
  if (owners.length !== 1) throw new Error(`${refs[0]?.file}: several owners`);
  const owner = owners[0]!;
  const lines = refs.map((r) => {
    const extra = [
      r.view && r.view !== "—" ? `views/${r.view}.blade.php` : "",
      r.js && r.js !== "—" ? `public/viewjs/${r.js}.js` : "",
    ]
      .filter(Boolean)
      .join(", ");
    return `//   ${r.method} ${r.path} -> ${r.handler}${extra ? ` (${extra})` : ""}`;
  });
  return {
    owner,
    header: `// Owner WP: ${owner}
// Legacy route (reference/ui-routes.md):
${lines.join("\n")}
// Stub created by P1-02: ${STUB_MARKER(owner)}`,
  };
}

function genPageStub(refs: UiRef[]): string {
  const { owner, header } = uiHeader(refs);
  const legacyRoute = refs.find((r) => r.method === "GET")?.path ?? refs[0]!.path;
  return `${header}
import { NotMigrated } from "@/components/placeholder/not-migrated";

export default function Page() {
  return <NotMigrated wp="${owner}" legacyRoute="${legacyRoute}" />;
}
`;
}

function genUiRouteStub(refs: UiRef[]): string {
  const { owner, header } = uiHeader(refs);
  const methods = [...new Set(refs.map((r) => r.method))];
  return `${header}
import { notImplementedResponse } from "@/lib/not-implemented";

${methods
  .map(
    (m) => `export function ${m}(): Response {
  return notImplementedResponse("${owner}");
}`,
  )
  .join("\n\n")}
`;
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    map.set(k, [...(map.get(k) ?? []), item]);
  }
  return map;
}

// ---------------------------------------------------------------------------
// Plan of all files
// ---------------------------------------------------------------------------

interface Planned {
  file: string;
  owner: string;
  content: () => string;
}

function plan(): Planned[] {
  const files: Planned[] = [];
  const server = path.join(SRC, "server");
  for (const t of tableRefs) {
    files.push({
      file: path.join(server, "db", "models", `${t.name}.ts`),
      owner: t.owner,
      content: () => genModelStub(t),
    });
  }
  for (const v of viewRefs) {
    files.push({
      file: path.join(server, "readmodels", `${v.name}.ts`),
      owner: v.owner,
      content: () => genReadModelStub(v),
    });
  }
  for (const t of triggerRefs) {
    files.push({
      file: path.join(server, "hooks", t.table, `${t.name}.ts`),
      owner: t.owner,
      content: () => genHookStub(t),
    });
  }
  for (const [file, refs] of groupBy(apiRefs, (r) => r.file)) {
    files.push({
      file: path.join(APP, file),
      owner: refs[0]!.owner,
      content: () => genApiStub(file, refs),
    });
  }
  files.push({
    file: path.join(APP, "api", "[...notFound]", "route.ts"),
    owner: "P1-08",
    content: genNotFoundApiStub,
  });
  for (const [file, refs] of groupBy(uiRefs, (r) => r.file)) {
    files.push({
      file: path.join(APP, file),
      owner: refs[0]!.owner,
      content: () => (file.endsWith("page.tsx") ? genPageStub(refs) : genUiRouteStub(refs)),
    });
  }
  return files;
}

function check(files: Planned[]): number {
  let errors = 0;
  for (const f of files) {
    const rel = path.relative(WEB, f.file);
    if (!fs.existsSync(f.file)) {
      console.error(`missing: ${rel} (owner ${f.owner})`);
      errors++;
      continue;
    }
    const content = fs.readFileSync(f.file, "utf8");
    const header = /Owner WP: (\S+)/.exec(content)?.[1];
    if (header !== f.owner) {
      console.error(`wrong owner: ${rel} has ${header ?? "none"}, inventory says ${f.owner}`);
      errors++;
    }
  }
  console.log(`checked ${files.length} files, ${errors} problem(s)`);
  return errors;
}

const files = plan();
if (CHECK_ONLY) {
  process.exit(check(files) === 0 ? 0 : 1);
}

const contracts = path.join(SRC, "server", "contracts");
await emit(path.join(contracts, "legacy-schema.ts"), genLegacySchema());
await emit(path.join(SRC, "server", "db", "models", "index.ts"), genModelRegistry());
await emit(path.join(SRC, "server", "readmodels", "index.ts"), genReadModelRegistry());
await emit(path.join(SRC, "server", "hooks", "index.ts"), genHookRegistry());
for (const f of files) await emit(f.file, f.content());

console.log(
  `written: ${written.length}, unchanged: ${unchanged.length}, conflicts: ${conflicts.length}`,
);
for (const c of conflicts) console.error(`conflict (not overwritten, use --force): ${c}`);
if (conflicts.length > 0) process.exit(1);

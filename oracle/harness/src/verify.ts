import { compareJson, type CompareOptions, type Diff } from "./compare.ts";
import type { BinaryMode, DecodedBody } from "./decode.ts";
import type { RecordedResponse, RunRecord } from "./runner.ts";
import { afterStateLabel, type Scenario } from "./scenario.ts";

function compareBodies(
  expected: DecodedBody,
  actual: DecodedBody,
  prefix: string,
  options: CompareOptions,
  binary: BinaryMode,
): Diff[] {
  if (binary === "type" && (expected.kind === "binary" || expected.kind === "image")) return [];
  if (expected.kind !== actual.kind) {
    return [
      {
        path: prefix,
        kind: "type",
        expected: expected.kind,
        actual: actual.kind,
        message: "body kind differs",
      },
    ];
  }
  switch (expected.kind) {
    case "empty":
      return [];
    case "json":
      return compareJson(expected.value, (actual as typeof expected).value, options, prefix);
    case "ics":
      return compareJson(
        { calendar: expected.calendar, events: expected.events },
        {
          calendar: (actual as typeof expected).calendar,
          events: (actual as typeof expected).events,
        },
        {},
        prefix,
      );
    case "image": {
      const a = actual as typeof expected;
      if (binary === "hash") return compareJson(expected.sha256, a.sha256, {}, `${prefix}.sha256`);
      // Images are re-encoded by a different library: compare what they show, not their bytes.
      return compareJson(
        { width: expected.width, height: expected.height },
        { width: a.width, height: a.height },
        {},
        prefix,
      );
    }
    case "text":
      return compareJson(expected.value, (actual as typeof expected).value, {}, prefix);
    case "text-hash":
    case "binary": {
      const a = actual as typeof expected;
      return compareJson(
        { sha256: expected.sha256, size: expected.size },
        { sha256: a.sha256, size: a.size },
        {},
        prefix,
      );
    }
  }
}

/**
 * Headers are compared only where the golden file has them: legacy sets e.g. `Cache-Control` only on
 * some routes, and other headers the new app adds on top are not part of the contract (ADR-003).
 */
function compareResponses(
  expected: RecordedResponse,
  actual: RecordedResponse,
  prefix: string,
  options: CompareOptions,
  binary: BinaryMode,
): Diff[] {
  const diffs: Diff[] = [];
  if (expected.status !== actual.status) {
    diffs.push({
      path: `${prefix}.status`,
      kind: "value",
      expected: expected.status,
      actual: actual.status,
    });
  }
  for (const [name, value] of Object.entries(expected.headers)) {
    const got = actual.headers[name];
    if (got === undefined)
      diffs.push({ path: `${prefix}.headers['${name}']`, kind: "missing", expected: value });
    else if (got !== value)
      diffs.push({
        path: `${prefix}.headers['${name}']`,
        kind: "value",
        expected: value,
        actual: got,
      });
  }
  diffs.push(...compareBodies(expected.body, actual.body, `${prefix}.body`, options, binary));
  return diffs;
}

/** Compares a fresh run with its golden recording, using the scenario's comparison options. */
export function compareRuns(golden: RunRecord, actual: RunRecord, scenario: Scenario): Diff[] {
  const diffs: Diff[] = [];
  const n = Math.max(golden.steps.length, actual.steps.length);
  for (let i = 0; i < n; i++) {
    const e = golden.steps[i];
    const a = actual.steps[i];
    const step = scenario.steps[i];
    const prefix = `steps[${i}]`;
    if (!e) {
      diffs.push({
        path: prefix,
        kind: "extra",
        message: `step not in the golden file: ${a?.name}`,
      });
      continue;
    }
    if (!a) {
      diffs.push({ path: prefix, kind: "missing", message: `step did not run: ${e.name}` });
      continue;
    }
    diffs.push(
      ...compareResponses(
        e.response,
        a.response,
        prefix,
        { unordered: step?.unordered },
        step?.binary ?? "auto",
      ),
    );
  }

  const expectedState = golden.afterState ?? {};
  const actualState = actual.afterState ?? {};
  for (const [label, e] of Object.entries(expectedState)) {
    const a = actualState[label];
    const prefix = `afterState['${label}']`;
    if (!a) {
      diffs.push({ path: prefix, kind: "missing", message: "after-state snapshot not taken" });
      continue;
    }
    const item = scenario.afterState?.find((s) => afterStateLabel(s) === label);
    const unordered = item && typeof item !== "string" ? item.unordered : undefined;
    diffs.push(...compareResponses(e, a, prefix, { unordered }, "auto"));
  }
  for (const label of Object.keys(actualState)) {
    if (!(label in expectedState)) diffs.push({ path: `afterState['${label}']`, kind: "extra" });
  }
  return diffs;
}

function show(value: unknown): string {
  const s = JSON.stringify(value);
  if (s === undefined) return "undefined";
  return s.length > 200 ? `${s.slice(0, 200)}…` : s;
}

export function formatDiff(d: Diff): string {
  const parts = [`${d.path}: ${d.kind}`];
  if (d.message) parts.push(`(${d.message})`);
  if ("expected" in d && d.kind !== "extra") parts.push(`expected ${show(d.expected)}`);
  if ("actual" in d && d.kind !== "missing" && d.kind !== "unmatched")
    parts.push(`actual ${show(d.actual)}`);
  return parts.join(" ");
}

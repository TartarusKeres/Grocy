import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Diff } from "./compare.ts";
import { goldenPathFor, repoRelative } from "./paths.ts";
import { runScenario, type RunRecord } from "./runner.ts";
import { loadScenario } from "./scenario.ts";
import type { Target } from "./targets.ts";
import { compareRuns } from "./verify.ts";

export interface SuiteOptions {
  /** Where golden files live when the scenarios are outside oracle/scenarios/. */
  goldenDir?: string;
  /** Called after each scenario (progress output). */
  onResult?: (result: ScenarioOutcome) => void;
}

export interface ScenarioOutcome {
  scenario: string;
  golden: string;
  ok: boolean;
  /** Problems while running (failed expect/capture, errors, stale or missing golden file). */
  problems: string[];
  /** Verify only: differences from the golden file. */
  diffs: Diff[];
}

export function serializeGolden(record: RunRecord): string {
  return `${JSON.stringify(record, null, 2)}\n`;
}

export async function readGolden(file: string): Promise<RunRecord> {
  return JSON.parse(await readFile(file, "utf8")) as RunRecord;
}

async function each(
  files: string[],
  target: Target,
  options: SuiteOptions,
  fn: (file: string, golden: string) => Promise<ScenarioOutcome>,
): Promise<ScenarioOutcome[]> {
  const results: ScenarioOutcome[] = [];
  try {
    for (const file of files) {
      const golden = goldenPathFor(file, options.goldenDir);
      let outcome: ScenarioOutcome;
      try {
        outcome = await fn(file, golden);
      } catch (err) {
        outcome = {
          scenario: repoRelative(file),
          golden: repoRelative(golden),
          ok: false,
          problems: [(err as Error).message],
          diffs: [],
        };
      }
      results.push(outcome);
      options.onResult?.(outcome);
    }
  } finally {
    await target.dispose();
  }
  return results;
}

/**
 * Records golden files: resets the target (normally the legacy runner) to each scenario's fixture,
 * runs the scenario and writes oracle/golden/<domain>/<name>.json. A scenario with problems
 * (failed `expect`, failed capture) is not written.
 */
export function recordScenarios(
  files: string[],
  target: Target,
  options: SuiteOptions = {},
): Promise<ScenarioOutcome[]> {
  return each(files, target, options, async (file, golden) => {
    const loaded = await loadScenario(file);
    const { scenario } = loaded;
    const session = await target.reset({
      fixture: scenario.fixture,
      now: scenario.now,
      env: scenario.env ?? {},
    });
    const { record, problems } = await runScenario(loaded, session);
    if (problems.length === 0) {
      await mkdir(path.dirname(golden), { recursive: true });
      await writeFile(golden, serializeGolden(record));
    }
    return {
      scenario: repoRelative(file),
      golden: repoRelative(golden),
      ok: problems.length === 0,
      problems,
      diffs: [],
    };
  });
}

export interface VerifyOptions extends SuiteOptions {
  /** Verify even if the scenario file changed since it was recorded. */
  allowStale?: boolean;
}

/** Replays scenarios against a target and compares the responses with the golden files. */
export function verifyScenarios(
  files: string[],
  target: Target,
  options: VerifyOptions = {},
): Promise<ScenarioOutcome[]> {
  return each(files, target, options, async (file, golden) => {
    const loaded = await loadScenario(file);
    const { scenario } = loaded;
    const base = { scenario: repoRelative(file), golden: repoRelative(golden) };
    let expected: RunRecord;
    try {
      expected = await readGolden(golden);
    } catch {
      return {
        ...base,
        ok: false,
        problems: [`no golden file ${base.golden}: record it first`],
        diffs: [],
      };
    }
    const problems: string[] = [];
    if (expected.scenarioSha256 !== loaded.sha256) {
      const msg = `golden file is stale: ${base.scenario} changed since it was recorded; record it again`;
      if (!options.allowStale) return { ...base, ok: false, problems: [msg], diffs: [] };
    }
    const session = await target.reset({
      fixture: scenario.fixture,
      now: scenario.now,
      env: scenario.env ?? {},
    });
    const run = await runScenario(loaded, session);
    problems.push(...run.problems);
    const diffs = compareRuns(expected, run.record, scenario);
    return { ...base, ok: problems.length === 0 && diffs.length === 0, problems, diffs };
  });
}

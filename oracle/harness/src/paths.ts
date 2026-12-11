import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** The oracle/ directory (this file is oracle/harness/src/paths.ts). */
export const ORACLE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const SCENARIOS_DIR = path.join(ORACLE_DIR, "scenarios");
export const GOLDEN_DIR = path.join(ORACLE_DIR, "golden");

const SCENARIO_EXT = /\.ya?ml$/;

/**
 * Resolves command-line selectors to scenario files. A selector is a scenario file, a directory
 * (searched recursively), or a domain name under oracle/scenarios/ (e.g. `_examples`, `stock`).
 * Files and directories whose name starts with "." are skipped.
 */
export async function findScenarios(selectors: string[], cwd = process.cwd()): Promise<string[]> {
  const found = new Set<string>();
  for (const selector of selectors) {
    const candidates = [path.resolve(cwd, selector), path.join(SCENARIOS_DIR, selector)];
    let hit: string | null = null;
    for (const c of candidates) {
      if (await exists(c)) {
        hit = c;
        break;
      }
    }
    if (!hit) throw new Error(`No scenario file, directory or domain "${selector}"`);
    if ((await stat(hit)).isDirectory()) {
      for (const f of await walk(hit)) found.add(f);
    } else {
      found.add(hit);
    }
  }
  return [...found].sort();
}

async function exists(p: string): Promise<boolean> {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (SCENARIO_EXT.test(entry.name)) out.push(full);
  }
  return out;
}

/**
 * Golden file of a scenario: oracle/scenarios/<domain>/<name>.yaml → oracle/golden/<domain>/<name>.json.
 * Scenarios outside oracle/scenarios/ need an explicit golden directory.
 */
export function goldenPathFor(scenarioFile: string, goldenDir?: string): string {
  const base = path.basename(scenarioFile).replace(SCENARIO_EXT, ".json");
  if (goldenDir) return path.join(goldenDir, base);
  const rel = path.relative(SCENARIOS_DIR, scenarioFile);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error(`${scenarioFile} is outside ${SCENARIOS_DIR}; pass --golden-dir`);
  }
  return path.join(GOLDEN_DIR, rel).replace(SCENARIO_EXT, ".json");
}

/** Path relative to the repository root, with forward slashes (stored in golden files). */
export function repoRelative(file: string): string {
  return path.relative(path.dirname(ORACLE_DIR), file).split(path.sep).join("/");
}

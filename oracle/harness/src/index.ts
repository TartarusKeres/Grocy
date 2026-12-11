/**
 * Library entry point of the contract harness, for the web side's contract runner (P1-12).
 * The command line (src/cli.ts) is a thin wrapper around these functions.
 */
export {
  compareJson,
  numbersEqual,
  FLOAT_TOLERANCE,
  type Diff,
  type CompareOptions,
} from "./compare.ts";
export { decodeBody, normalizeContentType, type DecodedBody, type BinaryMode } from "./decode.ts";
export { parseIcs, IGNORED_PROPERTIES } from "./ics.ts";
export {
  maskJson,
  maskString,
  MASK,
  CREATED_MASK,
  BASE_URL_MASK,
  MASKED_KEYS,
  type MaskContext,
} from "./normalize.ts";
export { findScenarios, goldenPathFor, ORACLE_DIR, SCENARIOS_DIR, GOLDEN_DIR } from "./paths.ts";
export {
  runScenario,
  DEFAULT_HEADERS,
  API_KEY_HEADER,
  GOLDEN_FORMAT,
  type RunRecord,
  type RunResult,
  type StepRecord,
} from "./runner.ts";
export {
  loadScenario,
  parseScenario,
  DEFAULT_NOW,
  type Scenario,
  type Step,
  type Auth,
  type LoadedScenario,
} from "./scenario.ts";
export {
  recordScenarios,
  verifyScenarios,
  readGolden,
  serializeGolden,
  type ScenarioOutcome,
} from "./suite.ts";
export {
  legacyTarget,
  commandTarget,
  staticTarget,
  parseKeyValues,
  type Target,
  type TargetSession,
  type ResetRequest,
} from "./targets.ts";
export { compareRuns, formatDiff } from "./verify.ts";

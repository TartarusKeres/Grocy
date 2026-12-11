#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { findScenarios, goldenPathFor, repoRelative } from "./paths.ts";
import { loadScenario } from "./scenario.ts";
import { recordScenarios, verifyScenarios, type ScenarioOutcome } from "./suite.ts";
import { commandTarget, legacyTarget, staticTarget, type Target } from "./targets.ts";
import { formatDiff } from "./verify.ts";

const USAGE = `Grocy contract harness (oracle/harness)

Usage:
  node src/cli.ts record <scenario|dir|domain>... [options]
  node src/cli.ts verify <scenario|dir|domain>... [options]
  node src/cli.ts list   <scenario|dir|domain>...

A selector is a scenario file, a directory, or a domain under oracle/scenarios/ (e.g. _examples).

record   Runs each scenario against the legacy runner (oracle/legacy-runner/reset.sh) and writes
         oracle/golden/<domain>/<name>.json.
verify   Runs each scenario against a target and compares with the golden files.
list     Validates the scenarios and prints them with their golden file.

Options:
  --port <n>            legacy runner port (default $ORACLE_PORT or 8111)
  --keep-running        do not stop the legacy runner at the end
  --golden-dir <dir>    golden directory for scenarios outside oracle/scenarios/
  --against <target>    verify only: legacy | command | static
                        (default: command if --reset-cmd/$HARNESS_RESET_CMD is set, else static
                        if --base-url is given)
  --reset-cmd <cmd>     verify: shell command that resets the target ($HARNESS_RESET_CMD)
  --stop-cmd <cmd>      verify: shell command run once at the end ($HARNESS_STOP_CMD)
  --base-url <url>      verify --against static: running server, NOT reset between scenarios
  --api-key <key>       verify --against static: API key to send
  --allow-stale         verify: compare even if a scenario changed since it was recorded
  --report <file>       verify: write a JSON report
  --verbose             show the output of the reset commands
  -h, --help            this help
`;

function fail(message: string): never {
  process.stderr.write(`${message}\n\nRun with --help for usage.\n`);
  process.exit(2);
}

function printOutcome(o: ScenarioOutcome, verb: string): void {
  const mark = o.ok ? "ok  " : "FAIL";
  process.stdout.write(`${mark} ${o.scenario}${o.ok ? ` -> ${verb} ${o.golden}` : ""}\n`);
  for (const p of o.problems) process.stdout.write(`       ! ${p.replace(/\n/g, "\n         ")}\n`);
  const shown = o.diffs.slice(0, 50);
  for (const d of shown) process.stdout.write(`       - ${formatDiff(d)}\n`);
  if (o.diffs.length > shown.length)
    process.stdout.write(`       … ${o.diffs.length - shown.length} more differences\n`);
}

function summary(results: ScenarioOutcome[]): number {
  const failed = results.filter((r) => !r.ok).length;
  process.stdout.write(
    `\n${results.length - failed} passed, ${failed} failed (${results.length} scenarios)\n`,
  );
  return failed === 0 ? 0 : 1;
}

async function main(argv: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      port: { type: "string" },
      "keep-running": { type: "boolean" },
      "golden-dir": { type: "string" },
      against: { type: "string" },
      "reset-cmd": { type: "string" },
      "stop-cmd": { type: "string" },
      "base-url": { type: "string" },
      "api-key": { type: "string" },
      "allow-stale": { type: "boolean" },
      report: { type: "string" },
      verbose: { type: "boolean" },
      help: { type: "boolean", short: "h" },
    },
  });
  const [command, ...selectors] = positionals;
  if (values.help || !command) {
    process.stdout.write(USAGE);
    return values.help ? 0 : 2;
  }
  if (!["record", "verify", "list"].includes(command)) fail(`Unknown command "${command}"`);
  if (selectors.length === 0) fail("Give at least one scenario file, directory or domain");

  const files = await findScenarios(selectors);
  if (files.length === 0) fail(`No scenarios found for: ${selectors.join(" ")}`);
  const goldenDir = values["golden-dir"] ? path.resolve(values["golden-dir"]) : undefined;
  const port = values.port ? Number(values.port) : undefined;
  if (values.port && !Number.isInteger(port)) fail(`--port must be a number, got "${values.port}"`);

  if (command === "list") {
    let bad = 0;
    for (const file of files) {
      try {
        const { scenario } = await loadScenario(file);
        process.stdout.write(
          `${repoRelative(file)}  fixture=${scenario.fixture} now="${scenario.now}" steps=${scenario.steps.length}` +
            `  -> ${repoRelative(goldenPathFor(file, goldenDir))}\n`,
        );
      } catch (err) {
        bad++;
        process.stdout.write(`INVALID ${(err as Error).message}\n`);
      }
    }
    return bad === 0 ? 0 : 1;
  }

  if (command === "record") {
    const target = legacyTarget({
      port,
      keepRunning: values["keep-running"],
      verbose: values.verbose,
    });
    process.stdout.write(`Recording ${files.length} scenario(s) against ${target.name}\n`);
    const results = await recordScenarios(files, target, {
      goldenDir,
      onResult: (o) => printOutcome(o, "wrote"),
    });
    return summary(results);
  }

  // verify
  const resetCmd = values["reset-cmd"] ?? process.env.HARNESS_RESET_CMD;
  const against =
    values.against ?? (resetCmd ? "command" : values["base-url"] ? "static" : undefined);
  let target: Target;
  switch (against) {
    case "legacy":
      target = legacyTarget({ port, keepRunning: values["keep-running"], verbose: values.verbose });
      break;
    case "command":
      if (!resetCmd) fail("--against command needs --reset-cmd or $HARNESS_RESET_CMD");
      target = commandTarget({
        resetCommand: resetCmd,
        stopCommand: values["stop-cmd"] ?? process.env.HARNESS_STOP_CMD,
        verbose: values.verbose,
      });
      break;
    case "static":
      if (!values["base-url"]) fail("--against static needs --base-url");
      target = staticTarget({ baseUrl: values["base-url"], apiKey: values["api-key"] ?? null });
      break;
    case undefined:
      fail("verify needs a target: --against legacy, --reset-cmd <cmd> or --base-url <url>");
    default:
      fail(`Unknown target "${against}" (legacy | command | static)`);
  }
  process.stdout.write(`Verifying ${files.length} scenario(s) against ${target.name}\n`);
  const results = await verifyScenarios(files, target, {
    goldenDir,
    allowStale: values["allow-stale"],
    onResult: (o) => printOutcome(o, "matches"),
  });
  if (values.report) {
    const report = path.resolve(values.report);
    await mkdir(path.dirname(report), { recursive: true });
    await writeFile(report, `${JSON.stringify({ target: target.name, results }, null, 2)}\n`);
    process.stdout.write(`Report: ${report}\n`);
  }
  return summary(results);
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (err: unknown) => {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(2);
  },
);

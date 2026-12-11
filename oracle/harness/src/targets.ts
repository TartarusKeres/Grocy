import { spawn } from "node:child_process";
import path from "node:path";
import { ORACLE_DIR } from "./paths.ts";

/** What a target needs to prepare before a scenario runs. */
export interface ResetRequest {
  /** Fixture name (a directory under oracle/fixtures/) or "_fresh". */
  fixture: string;
  /** Scenario instant, `YYYY-MM-DD HH:MM:SS`. */
  now: string;
  /** Legacy setting overrides (`GROCY_*`) for this scenario. */
  env: Record<string, string>;
}

/** A target after a reset: where to send requests and with which API key. */
export interface TargetSession {
  baseUrl: string;
  apiKey: string | null;
}

export interface Target {
  readonly name: string;
  /** Brings the target into the state of the fixture at the scenario instant. */
  reset(req: ResetRequest): Promise<TargetSession>;
  /** Stops whatever reset started. */
  dispose(): Promise<void>;
}

export interface CommandResult {
  stdout: string;
  stderr: string;
}

export function runCommand(
  file: string,
  args: string[],
  env: NodeJS.ProcessEnv,
  options: { shell?: boolean; verbose?: boolean } = {},
): Promise<CommandResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(file, args, {
      env,
      shell: options.shell ?? false,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d: Buffer) => (stdout += d.toString()));
    child.stderr.on("data", (d: Buffer) => {
      stderr += d.toString();
      if (options.verbose) process.stderr.write(d);
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else {
        const shown = options.shell ? file : [file, ...args].join(" ");
        reject(
          new Error(
            `command failed (exit ${code}): ${shown}\n${stderr.trim().split("\n").slice(-20).join("\n")}`,
          ),
        );
      }
    });
  });
}

/** Reads `KEY=VALUE` lines as printed by the legacy runner (values may be bash %q-quoted). */
export function parseKeyValues(stdout: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of stdout.split("\n")) {
    const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line.trim());
    if (m) out[m[1]!] = unquoteBash(m[2]!);
  }
  return out;
}

function unquoteBash(value: string): string {
  if (value.startsWith("$'") && value.endsWith("'")) {
    return value
      .slice(2, -1)
      .replace(/\\(.)/g, (_, c: string) => ({ n: "\n", t: "\t", "'": "'", "\\": "\\" })[c] ?? c);
  }
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1);
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1);
  return value.replace(/\\(.)/g, "$1");
}

function sessionFrom(values: Record<string, string>, source: string): TargetSession {
  const baseUrl = values.BASE_URL ?? values.ORACLE_BASE_URL;
  if (!baseUrl) throw new Error(`${source} printed no BASE_URL=… (or ORACLE_BASE_URL=…) line`);
  return { baseUrl, apiKey: values.API_KEY ?? values.ORACLE_API_KEY ?? null };
}

export interface LegacyTargetOptions {
  port?: number;
  /** Leave the runner running after dispose() (for poking at it by hand). */
  keepRunning?: boolean;
  verbose?: boolean;
}

/** The legacy PHP app through oracle/legacy-runner (P0-01). */
export function legacyTarget(options: LegacyTargetOptions = {}): Target {
  const runnerDir = path.join(ORACLE_DIR, "legacy-runner");
  const port = String(options.port ?? process.env.ORACLE_PORT ?? 8111);
  let started = false;
  return {
    name: `legacy (port ${port})`,
    async reset(req) {
      const env = { ...process.env, ...req.env, ORACLE_NOW: req.now, ORACLE_PORT: port };
      const { stdout } = await runCommand(
        path.join(runnerDir, "reset.sh"),
        [req.fixture, port],
        env,
        {
          verbose: options.verbose,
        },
      );
      started = true;
      return sessionFrom(parseKeyValues(stdout), "reset.sh");
    },
    async dispose() {
      if (!started || options.keepRunning) return;
      await runCommand(path.join(runnerDir, "stop.sh"), [port], process.env, {
        verbose: options.verbose,
      });
    },
  };
}

export interface CommandTargetOptions {
  /** Shell command that resets the target, e.g. the web side's contract runner hook (P1-12). */
  resetCommand: string;
  /** Optional shell command run once at the end. */
  stopCommand?: string;
  verbose?: boolean;
}

/**
 * A target reset by a shell command. The command gets the environment variables
 * HARNESS_FIXTURE, HARNESS_NOW and HARNESS_ENV (the scenario's GROCY_* overrides as JSON; they are
 * also set directly), and must print `BASE_URL=<url>` and optionally `API_KEY=<key>` on stdout
 * (the legacy runner's `ORACLE_BASE_URL` / `ORACLE_API_KEY` are accepted too).
 */
export function commandTarget(options: CommandTargetOptions): Target {
  return {
    name: `command (${options.resetCommand})`,
    async reset(req) {
      const env = {
        ...process.env,
        ...req.env,
        HARNESS_FIXTURE: req.fixture,
        HARNESS_NOW: req.now,
        HARNESS_ENV: JSON.stringify(req.env),
      };
      const { stdout } = await runCommand(options.resetCommand, [], env, {
        shell: true,
        verbose: options.verbose,
      });
      return sessionFrom(parseKeyValues(stdout), "the reset command");
    },
    async dispose() {
      if (options.stopCommand) {
        await runCommand(options.stopCommand, [], process.env, {
          shell: true,
          verbose: options.verbose,
        });
      }
    },
  };
}

/**
 * An already running server that is NOT reset between scenarios. Only useful for read-only
 * scenarios while developing; results of scenarios that write are meaningless.
 */
export function staticTarget(session: TargetSession): Target {
  return {
    name: `static (${session.baseUrl}, no reset)`,
    async reset() {
      return session;
    },
    async dispose() {},
  };
}

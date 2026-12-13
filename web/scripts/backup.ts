// Owner WP: P7-03
// Backup and restore of a Grocy installation: the MongoDB database (mongodump/mongorestore) plus
// the data directory (config.json, settingoverrides/, storage/). Runs with plain Node 26 (type
// stripping), so it imports nothing but node: modules. In the container (docker/entrypoint.sh):
//
//   docker compose exec grocy backup                   # data/backups/backup_<timestamp>.tgz
//   docker compose exec grocy list
//   docker compose stop grocy
//   docker compose run --rm grocy restore backup_2026-12-13_05-00-00.tgz --yes
//   docker compose start grocy
//
// Retention follows the legacy update.sh: backups older than 60 days are deleted after each
// backup (`find ./data/backups/*.tgz -mtime +60 -delete`). Archive layout:
//   mongo.archive.gz  (mongodump --archive --gzip of the Grocy database)
//   data/...          (the data directory without backups/)
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_KEEP_DAYS = 60;
export const BACKUP_DIR_NAME = "backups";
const MONGO_ARCHIVE = "mongo.archive.gz";
const DATA_ENTRY = "data";
const DAY_MS = 24 * 60 * 60 * 1000;

export interface BackupEnv {
  readonly dataPath: string;
  readonly mongodbUri: string;
}

export type Command =
  | { readonly name: "backup"; readonly keepDays: number }
  | { readonly name: "prune"; readonly keepDays: number }
  | { readonly name: "list" }
  | { readonly name: "restore"; readonly file: string; readonly yes: boolean }
  | { readonly name: "help" };

export class UsageError extends Error {}

const pad = (value: number): string => String(value).padStart(2, "0");

/** `backup_YYYY-MM-DD_HH-MM-SS.tgz` in local time, the name update.sh used. */
export function backupFileName(at: Date): string {
  const date = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
  const time = `${pad(at.getHours())}-${pad(at.getMinutes())}-${pad(at.getSeconds())}`;
  return `backup_${date}_${time}.tgz`;
}

export function isBackupFileName(name: string): boolean {
  return /^backup_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.tgz$/.test(name);
}

/**
 * The backups to delete: `.tgz` files modified more than `keepDays` whole days ago. Matches
 * `find -mtime +N` (age rounded down to whole days, strictly greater than N).
 */
export function expiredBackups(
  files: readonly { readonly name: string; readonly mtimeMs: number }[],
  nowMs: number,
  keepDays: number,
): string[] {
  return files
    .filter((file) => file.name.endsWith(".tgz"))
    .filter((file) => Math.floor((nowMs - file.mtimeMs) / DAY_MS) > keepDays)
    .map((file) => file.name)
    .sort();
}

function parseKeepDays(value: string | undefined): number {
  const days = Number(value);
  if (value === undefined || !Number.isInteger(days) || days < 0) {
    throw new UsageError(`--keep-days needs a whole number of days (got "${value ?? ""}")`);
  }
  return days;
}

export function parseArgs(argv: readonly string[]): Command {
  const [name, ...rest] = argv;
  let keepDays = DEFAULT_KEEP_DAYS;
  let yes = false;
  const positional: string[] = [];
  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (arg === "--keep-days") keepDays = parseKeepDays(rest[++i]);
    else if (arg?.startsWith("--keep-days=")) keepDays = parseKeepDays(arg.slice(12));
    else if (arg === "--yes" || arg === "-y") yes = true;
    else if (arg?.startsWith("-")) throw new UsageError(`Unknown option ${arg}`);
    else if (arg !== undefined) positional.push(arg);
  }
  switch (name) {
    case undefined:
    case "help":
    case "--help":
    case "-h":
      return { name: "help" };
    case "backup":
    case "prune":
      if (positional.length > 0) throw new UsageError(`${name} takes no arguments`);
      return { name, keepDays };
    case "list":
      return { name };
    case "restore": {
      const [file, ...extra] = positional;
      if (file === undefined || extra.length > 0) {
        throw new UsageError("restore needs exactly one backup file");
      }
      return { name, file, yes };
    }
    default:
      throw new UsageError(`Unknown command ${name}`);
  }
}

/** A restore argument is a file name in the backups directory or a path. */
export function resolveBackupFile(file: string, dataPath: string): string {
  if (file.includes("/")) return path.resolve(file);
  return path.join(dataPath, BACKUP_DIR_NAME, file);
}

export function envFrom(env: Readonly<Record<string, string | undefined>>): BackupEnv {
  const mongodbUri = env.GROCY_MONGODB_URI;
  if (mongodbUri === undefined || mongodbUri === "") {
    throw new UsageError("GROCY_MONGODB_URI is not set");
  }
  return { dataPath: path.resolve(env.GROCY_DATAPATH || "/data"), mongodbUri };
}

function run(command: string, args: readonly string[]): void {
  const result = spawnSync(command, args, { stdio: ["ignore", "inherit", "inherit"] });
  if (result.error) throw new Error(`${command}: ${result.error.message}`);
  if (result.status !== 0) {
    throw new Error(`${command} exited with ${result.status ?? result.signal ?? "unknown"}`);
  }
}

function backupDir(env: BackupEnv): string {
  return path.join(env.dataPath, BACKUP_DIR_NAME);
}

function listBackupFiles(env: BackupEnv): { name: string; mtimeMs: number; size: number }[] {
  const dir = backupDir(env);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name.endsWith(".tgz"))
    .map((name) => {
      const stat = statSync(path.join(dir, name));
      return { name, mtimeMs: stat.mtimeMs, size: stat.size };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function prune(env: BackupEnv, keepDays: number, nowMs: number): string[] {
  const expired = expiredBackups(listBackupFiles(env), nowMs, keepDays);
  for (const name of expired) rmSync(path.join(backupDir(env), name), { force: true });
  return expired;
}

export function createBackup(env: BackupEnv, at: Date): string {
  const dir = backupDir(env);
  mkdirSync(dir, { recursive: true });
  const target = path.join(dir, backupFileName(at));
  const staging = mkdtempSync(path.join(tmpdir(), "grocy-backup-"));
  try {
    run("mongodump", [
      `--uri=${env.mongodbUri}`,
      `--archive=${path.join(staging, MONGO_ARCHIVE)}`,
      "--gzip",
      "--quiet",
    ]);
    const partial = `${target}.partial`;
    run("tar", [
      "-czf",
      partial,
      `--exclude=./${BACKUP_DIR_NAME}`,
      "-C",
      staging,
      MONGO_ARCHIVE,
      "-C",
      env.dataPath,
      `--transform=s,^\\.,${DATA_ENTRY},`,
      ".",
    ]);
    run("mv", [partial, target]);
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
  return target;
}

export function restoreBackup(env: BackupEnv, file: string): void {
  if (!existsSync(file)) throw new UsageError(`Backup ${file} does not exist`);
  const staging = mkdtempSync(path.join(tmpdir(), "grocy-restore-"));
  try {
    run("tar", ["-xzf", file, "-C", staging]);
    const archive = path.join(staging, MONGO_ARCHIVE);
    const data = path.join(staging, DATA_ENTRY);
    if (!existsSync(archive) || !existsSync(data)) {
      throw new UsageError(
        `${file} is not a Grocy backup (${MONGO_ARCHIVE} or ${DATA_ENTRY}/ missing)`,
      );
    }
    run("mongorestore", [
      `--uri=${env.mongodbUri}`,
      `--archive=${archive}`,
      "--gzip",
      "--drop",
      "--quiet",
    ]);
    // Replace the data directory contents, keeping the backups.
    for (const entry of readdirSync(env.dataPath)) {
      if (entry !== BACKUP_DIR_NAME) {
        rmSync(path.join(env.dataPath, entry), { recursive: true, force: true });
      }
    }
    for (const entry of readdirSync(data)) {
      if (entry !== BACKUP_DIR_NAME) {
        cpSync(path.join(data, entry), path.join(env.dataPath, entry), { recursive: true });
      }
    }
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

const USAGE = `Usage: backup.ts <command>
  backup [--keep-days N]   write data/backups/backup_<timestamp>.tgz, then delete backups older
                           than N days (default ${DEFAULT_KEEP_DAYS})
  prune [--keep-days N]    only delete old backups
  list                     list the backups
  restore <file> --yes     restore a backup (file name in data/backups or a path). Replaces the
                           database and the data directory: stop the app first.
Environment: GROCY_MONGODB_URI (required), GROCY_DATAPATH (default /data).`;

export function main(
  argv: readonly string[],
  processEnv: Readonly<Record<string, string | undefined>>,
): number {
  try {
    const command = parseArgs(argv);
    if (command.name === "help") {
      console.log(USAGE);
      return 0;
    }
    const env = envFrom(processEnv);
    switch (command.name) {
      case "backup": {
        const target = createBackup(env, new Date());
        console.log(`Backup written to ${target}`);
        for (const name of prune(env, command.keepDays, Date.now())) {
          console.log(`Deleted old backup ${name}`);
        }
        return 0;
      }
      case "prune":
        for (const name of prune(env, command.keepDays, Date.now())) {
          console.log(`Deleted old backup ${name}`);
        }
        return 0;
      case "list":
        for (const file of listBackupFiles(env)) {
          console.log(`${file.name}\t${(file.size / 1024 / 1024).toFixed(1)} MiB`);
        }
        return 0;
      case "restore": {
        const file = resolveBackupFile(command.file, env.dataPath);
        if (!command.yes) {
          throw new UsageError(
            `restore replaces the database and ${env.dataPath}; run it again with --yes`,
          );
        }
        restoreBackup(env, file);
        console.log(`Restored ${file}. Start the app again.`);
        return 0;
      }
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    if (error instanceof UsageError) console.error(`\n${USAGE}`);
    return 1;
  }
}

if (
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  process.exitCode = main(process.argv.slice(2), process.env);
}

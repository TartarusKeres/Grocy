// Toolchain for web/: Node from web/.nvmrc, pnpm from web/package.json, web dependencies, MongoDB test binary.
// `mp setup` prepares everything idempotently (the SessionStart hook starts it in the background);
// `mp exec` / `mp pnpm` / `mp test` / `mp check` run commands with that toolchain and condensed output.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync, spawn, execFileSync } from 'node:child_process';
import { REPO, readText } from './plan.mjs';

export const MPDIR = path.join(REPO, '.mp');
export const CACHE = process.env.MP_CACHE || path.join(os.homedir(), '.cache', 'mp');
const WEB = path.join(REPO, 'web');
const HARNESS = path.join(REPO, 'oracle', 'harness');
const STATE = path.join(MPDIR, 'setup-state.json');
const LOCK = path.join(MPDIR, 'setup.lock');
const SETUP_LOG = path.join(MPDIR, 'logs', 'setup.log');
const PW_CHROMIUM = '/opt/pw-browsers/chromium';

export class EnvError extends Error { constructor(msg, code = 1) { super(msg); this.code = code; } }

const exists = (p) => fs.existsSync(p);
const readJson = (p, d) => { try { return JSON.parse(readText(p)); } catch { return d; } };
const sha = (...files) => { const h = crypto.createHash('sha1'); for (const f of files) if (exists(f)) h.update(readText(f)); return h.digest('hex').slice(0, 16); };
const logLine = (s) => { fs.mkdirSync(path.dirname(SETUP_LOG), { recursive: true }); fs.appendFileSync(SETUP_LOG, `[${new Date().toISOString()}] ${s}\n`); };

export const wantedNodeMajor = () => (exists(path.join(WEB, '.nvmrc')) ? readText(path.join(WEB, '.nvmrc')).trim().replace(/^v/, '').split('.')[0] : String(process.versions.node.split('.')[0]));
export const wantedPnpm = () => (readJson(path.join(WEB, 'package.json'), {}).packageManager || 'pnpm@').split('@')[1] || null;

/** Directory holding the wanted Node's `node`, `npm` and (after setup) `pnpm`, or null. */
export function nodeBin() {
  const major = wantedNodeMajor();
  if (process.versions.node.split('.')[0] === major) return path.dirname(process.execPath);
  if (exists(CACHE)) {
    const dirs = fs.readdirSync(CACHE).filter((d) => d.startsWith(`node-v${major}.`) && exists(path.join(CACHE, d, 'bin', 'node'))).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    if (dirs.length) return path.join(CACHE, dirs[0], 'bin');
  }
  const sys = spawnSync('bash', ['-lc', `ls -d ~/.nvm/versions/node/v${major}.*/bin 2>/dev/null | sort -V | tail -1`], { encoding: 'utf8' }).stdout.trim();
  return sys && exists(path.join(sys, 'node')) ? sys : null;
}

/** Environment for child processes: the wanted Node first on PATH, quiet colours, preinstalled Chromium. */
export function toolEnv(extra = {}) {
  const bin = nodeBin();
  const env = { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1', ...extra };
  if (bin) env.PATH = `${bin}${path.delimiter}${process.env.PATH}`;
  if (!env.PLAYWRIGHT_CHROMIUM_EXECUTABLE && exists(PW_CHROMIUM)) env.PLAYWRIGHT_CHROMIUM_EXECUTABLE = PW_CHROMIUM;
  return env;
}

const pidAlive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const lockPid = () => { const p = exists(LOCK) ? Number(readText(LOCK).trim()) : 0; return p && pidAlive(p) ? p : 0; };

function run(cmd, args, opts = {}) {
  logLine(`$ ${cmd} ${args.join(' ')}${opts.cwd ? `   (in ${path.relative(REPO, opts.cwd) || '.'})` : ''}`);
  const r = spawnSync(cmd, args, { encoding: 'utf8', env: toolEnv(), maxBuffer: 256 * 1024 * 1024, ...opts });
  fs.appendFileSync(SETUP_LOG, (r.stdout || '') + (r.stderr || ''));
  if (r.status !== 0) throw new EnvError(`setup step failed: ${cmd} ${args.join(' ')} (exit ${r.status}); see ${path.relative(REPO, SETUP_LOG)}`);
  return r.stdout || '';
}

function installNode() {
  const major = wantedNodeMajor();
  const idx = JSON.parse(execFileSync('curl', ['-sSfL', '--retry', '3', 'https://nodejs.org/dist/index.json'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  const v = idx.find((x) => x.version.startsWith(`v${major}.`));
  if (!v) throw new EnvError(`no Node v${major} release found on nodejs.org`);
  const arch = { x64: 'x64', arm64: 'arm64' }[process.arch] || 'x64';
  const name = `node-${v.version}-linux-${arch}`;
  fs.mkdirSync(CACHE, { recursive: true });
  const tar = path.join(CACHE, `${name}.tar.xz`);
  run('curl', ['-sSfL', '--retry', '3', '-o', tar, `https://nodejs.org/dist/${v.version}/${name}.tar.xz`]);
  run('tar', ['xJf', tar, '-C', CACHE]);
  fs.rmSync(tar, { force: true });
  return v.version;
}

/** Idempotent setup. Steps: node, pnpm, web deps, mongo binary; optionally the oracle harness deps. */
export function setup({ harness = false, force = false } = {}) {
  fs.mkdirSync(path.join(MPDIR, 'logs'), { recursive: true });
  const other = lockPid();
  if (other && other !== process.pid) throw new EnvError(`setup already running (pid ${other}); mp setup --wait`, 6);
  fs.writeFileSync(LOCK, String(process.pid));
  const state = force ? {} : readJson(STATE, {});
  const done = [];
  try {
    if (!nodeBin()) { done.push(`node ${installNode()}`); }
    const bin = nodeBin();
    if (!bin) throw new EnvError('Node install did not produce a usable binary');
    const pv = wantedPnpm();
    const have = spawnSync(path.join(bin, 'pnpm'), ['--version'], { encoding: 'utf8', env: toolEnv() }).stdout?.trim();
    if (pv && have !== pv) { run(path.join(bin, 'npm'), ['i', '-g', '--no-fund', '--no-audit', `pnpm@${pv}`]); done.push(`pnpm ${pv}`); }
    if (exists(WEB)) {
      const h = sha(path.join(WEB, 'pnpm-lock.yaml'), path.join(WEB, 'package.json'), path.join(WEB, 'pnpm-workspace.yaml'));
      if (state.web !== h || !exists(path.join(WEB, 'node_modules', '.modules.yaml'))) {
        run('pnpm', ['install', '--frozen-lockfile', '--reporter=append-only'], { cwd: WEB });
        state.web = h; done.push('web deps');
      }
      const mm = path.join(WEB, 'node_modules', 'mongodb-memory-server');
      if (exists(mm) && state.mongo !== h) {
        run('node', ['--input-type=module', '-e', "const m = await import('mongodb-memory-server'); console.log(await m.MongoBinary.getPath());"], { cwd: WEB });
        state.mongo = h; done.push('mongod binary');
      }
    }
    if (harness && exists(HARNESS)) {
      const h = sha(path.join(HARNESS, 'pnpm-lock.yaml'), path.join(HARNESS, 'package.json'));
      if (state.harness !== h || !exists(path.join(HARNESS, 'node_modules'))) {
        run('pnpm', ['install', '--frozen-lockfile', '--reporter=append-only'], { cwd: HARNESS });
        state.harness = h; done.push('harness deps');
      }
    }
    state.ok = true; state.at = new Date().toISOString();
    fs.writeFileSync(STATE, JSON.stringify(state, null, 2));
    logLine(`setup ok: ${done.join(', ') || 'nothing to do'}`);
    return `setup ok (node ${spawnSync('node', ['--version'], { encoding: 'utf8', env: toolEnv() }).stdout.trim()}, pnpm ${pv || '?'}${done.length ? `; installed: ${done.join(', ')}` : '; already complete'})`;
  } catch (e) {
    state.ok = false; fs.writeFileSync(STATE, JSON.stringify(state, null, 2));
    logLine(`setup FAILED: ${e.message}`);
    throw e;
  } finally {
    if (exists(LOCK) && Number(readText(LOCK)) === process.pid) fs.rmSync(LOCK, { force: true });
  }
}

/** Start setup detached (SessionStart hook). Returns immediately. */
export function setupBackground() {
  if (process.env.MP_SETUP === 'off' || !exists(WEB)) return 'setup skipped';
  if (lockPid()) return 'setup already running';
  fs.mkdirSync(path.join(MPDIR, 'logs'), { recursive: true });
  const out = fs.openSync(SETUP_LOG, 'a');
  const child = spawn(process.execPath, [path.join(REPO, 'migration-plan', 'tools', 'mp'), 'setup', '--quiet'], { cwd: REPO, detached: true, stdio: ['ignore', out, out], env: process.env });
  fs.writeFileSync(LOCK, String(child.pid));
  child.unref();
  return `setup started in the background (pid ${child.pid}); mp commands wait for it`;
}

/** Block until a background setup finishes; then make sure setup is complete (runs it if needed). */
export function ensureSetup({ quiet = true } = {}) {
  if (process.env.MP_SETUP === 'off') return '';
  const t0 = Date.now();
  while (lockPid() && lockPid() !== process.pid) {
    if (Date.now() - t0 > 20 * 60 * 1000) throw new EnvError('waited 20 min for the background setup; see .mp/logs/setup.log');
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);
  }
  const st = readJson(STATE, {});
  const h = exists(WEB) ? sha(path.join(WEB, 'pnpm-lock.yaml'), path.join(WEB, 'package.json'), path.join(WEB, 'pnpm-workspace.yaml')) : null;
  if (st.ok && nodeBin() && (!h || (st.web === h && exists(path.join(WEB, 'node_modules', '.modules.yaml'))))) return quiet ? '' : 'setup ok';
  return setup();
}

export function setupStatus() {
  const st = readJson(STATE, {});
  const pid = lockPid();
  return pid ? `setup running (pid ${pid}); log: .mp/logs/setup.log` : st.ok ? `setup ok (${st.at})` : exists(STATE) ? 'setup FAILED last time; run mp setup (log: .mp/logs/setup.log)' : 'setup not run yet; run mp setup';
}

// ---------- running commands with condensed output ----------
const ERR_RE = /(error|Error|ERR!|FAIL|✗|×|failed|Expected|Received|AssertionError|Cannot find|not assignable|TS\d{4}|warning)/;

/** Keep error lines with a little context, capped. */
export function condense(text, max = 80) {
  const lines = text.split('\n');
  const keep = new Set();
  lines.forEach((l, i) => { if (ERR_RE.test(l)) for (let k = Math.max(0, i - 1); k <= Math.min(lines.length - 1, i + 2); k++) keep.add(k); });
  let picked = [...keep].sort((a, b) => a - b).map((i) => lines[i]);
  if (!picked.length) picked = lines.filter((l) => l.trim()).slice(-25);
  return picked.length > max ? [...picked.slice(0, max), `… (${picked.length - max} more)`].join('\n') : picked.join('\n');
}

export function logFile(name) {
  fs.mkdirSync(path.join(MPDIR, 'logs'), { recursive: true });
  return path.join(MPDIR, 'logs', `${name}-${Date.now()}.log`);
}

/**
 * Run a command with the toolchain. Success: last `tail` lines. Failure: condensed errors + log path.
 * cwd: 'web' (default), 'repo', 'harness' or a path.
 */
export function exec(cmd, args, { cwd = 'web', tail = 15, env = {}, name = 'exec', setupFirst = true } = {}) {
  if (setupFirst) ensureSetup();
  const dir = { web: WEB, repo: REPO, harness: HARNESS }[cwd] || path.resolve(REPO, cwd);
  const r = spawnSync(cmd, args, { cwd: dir, encoding: 'utf8', env: toolEnv(env), maxBuffer: 256 * 1024 * 1024 });
  const outp = `$ ${cmd} ${args.join(' ')}\n${r.stdout || ''}${r.stderr || ''}${r.error ? String(r.error) : ''}`;
  const log = logFile(name);
  fs.writeFileSync(log, outp);
  const relLog = path.relative(REPO, log);
  if (r.status !== 0) {
    const e = new EnvError(`FAILED (exit ${r.status}): ${cmd} ${args.join(' ')}\n${condense(outp)}\n(full log: ${relLog})`, r.status || 1);
    e.output = outp;
    throw e;
  }
  const lines = outp.trimEnd().split('\n').slice(1);
  const shown = tail > 0 ? lines.slice(-tail) : [];
  return { output: outp, message: `${shown.join('\n')}${shown.length ? '\n' : ''}ok (full log: ${relLog})` };
}

export { WEB, HARNESS };

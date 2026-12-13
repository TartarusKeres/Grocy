// Answers about legacy behaviour without reading big files: fixture rows, SQL on fixture DBs,
// the running legacy app (oracle), and compact outlines of legacy pages (Blade view + view JS + UI capture notes).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { REPO, PLAN, readText, parseStatus, owns } from './plan.mjs';
import { MPDIR } from './env.mjs';

export class LegacyError extends Error { constructor(msg, code = 1) { super(msg); this.code = code; } }

const ORACLE = path.join(REPO, 'oracle');
const FIX = path.join(ORACLE, 'fixtures');
const RUNNER = path.join(ORACLE, 'legacy-runner');
const fixtures = () => fs.readdirSync(FIX).filter((d) => fs.existsSync(path.join(FIX, d, 'manifest.json')));
const cap = (lines, n, more) => (lines.length > n ? [...lines.slice(0, n), `… (${lines.length - n} more${more ? `; ${more}` : ''})`] : lines);

// ---------- mp fixture ----------
/**
 * `mp fixture <fixture> <table|view> [col=val ...] [--cols a,b] [--limit N]`
 * `mp fixture <fixture>`: row counts. Rows print one compact JSON per line ('' restored from empty_strings).
 */
export function fixture(args, o = {}) {
  const [fx, name, ...filters] = args;
  if (!fx || !fixtures().includes(fx)) return `usage: mp fixture <${fixtures().join('|')}> [table|view] [col=val ...] [--cols a,b] [--limit N]`;
  const dir = path.join(FIX, fx);
  if (!name) {
    const m = JSON.parse(readText(path.join(dir, 'manifest.json')));
    const counts = (d) => fs.readdirSync(path.join(dir, d)).map((f) => { const j = JSON.parse(readText(path.join(dir, d, f))); return `${j.name} ${j.rows.length}`; });
    return [`${fx}: now ${m.now || m.instant || '?'} ${m.timezone || ''}`.trim(), `tables: ${counts('dump').join(', ')}`, `views: ${counts('views').join(', ')}`].join('\n');
  }
  const file = [path.join(dir, 'dump', `${name}.json`), path.join(dir, 'views', `${name}.json`)].find((p) => fs.existsSync(p));
  if (!file) return `no table or view "${name}" in ${fx}; run mp fixture ${fx} for the list`;
  const text = readText(file);
  const j = JSON.parse(text);
  // Print the snapshot's own row lines (floats keep their ".0"); cells stored as '' are listed after the row.
  const raw = text.split('\n').filter((l) => l.startsWith('{"')).map((l) => l.replace(/,$/, ''));
  const empties = {};
  for (const [col, idxs] of Object.entries(j.empty_strings || {})) for (const i of idxs) (empties[i] ||= []).push(col);
  const conds = filters.map((f) => { const m = f.match(/^([^=<>!~]+)(=|!=|~)(.*)$/); if (!m) throw new LegacyError(`bad filter "${f}" (use col=val, col!=val or col~substring)`); return m.slice(1); });
  const cols = o.cols ? String(o.cols).split(',') : null;
  const limit = Number(o.limit || 50);
  const lines = [];
  j.rows.forEach((r, i) => {
    const val = (c) => (empties[i]?.includes(c) ? '' : r[c] === null ? 'null' : String(r[c]));
    if (!conds.every(([c, op, v]) => (op === '=' ? val(c) === v : op === '!=' ? val(c) !== v : val(c).includes(v)))) return;
    let line = cols ? `{${cols.map((c) => `${JSON.stringify(c)}:${empties[i]?.includes(c) ? '""' : (raw[i].match(new RegExp(`"${c}":((?:"(?:[^"\\\\]|\\\\.)*"|[^,}]+))`)) || [, 'undefined'])[1]}`).join(',')}}` : raw[i];
    if (!cols && empties[i]) line += `   '' in: ${empties[i].join(', ')}`;
    lines.push(line);
  });
  return [`${j.type} ${j.name} (${fx}): ${lines.length}/${j.rows.length} rows; columns: ${j.columns.join(', ')}`, ...cap(lines, limit, '--limit N')].join('\n');
}

// ---------- mp sqlite ----------
const SQLITE_PHP = `<?php
$db = $argv[1]; $sql = $argv[2];
$pdo = new PDO('sqlite:' . $db); $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
$pdo->sqliteCreateFunction('regexp', function ($p, $v) { return preg_match('/' . str_replace('/', '\\\\/', $p) . '/', (string)$v) === 1 ? 1 : 0; });
$pdo->sqliteCreateFunction('ceil', function ($v) { return $v === null ? null : ceil($v); });
$us = $pdo->prepare('SELECT value FROM user_settings WHERE user_id = 1 AND key = :k');
$pdo->sqliteCreateFunction('grocy_user_setting', function ($k) use ($us) { $us->execute([':k' => $k]); $r = $us->fetch(); if ($r) return $r['value']; $d = ['stock_due_soon_days' => 5, 'shopping_list_auto_add_below_min_stock_amount' => 0]; return $d[$k] ?? null; });
foreach ($pdo->query($sql) as $row) echo json_encode($row, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION), "\\n";
`;

/** `mp sqlite <fixture> "<SQL>" [--limit N]`: run SQL on a read-only copy of a fixture DB (legacy SQL functions registered). */
export function sqlite(args, o = {}) {
  const [fx, ...rest] = args;
  const q = rest.join(' ');
  if (!fx || !q || !fixtures().includes(fx)) return `usage: mp sqlite <${fixtures().join('|')}> "<SQL>" [--limit N]  (user-setting functions use user 1 and defaults)`;
  fs.mkdirSync(path.join(MPDIR, 'tmp'), { recursive: true });
  const copy = path.join(MPDIR, 'tmp', `${fx}.db`);
  fs.copyFileSync(path.join(FIX, fx, 'grocy.db'), copy);
  const script = path.join(MPDIR, 'tmp', 'sqlite.php');
  fs.writeFileSync(script, SQLITE_PHP);
  const r = spawnSync('php', [script, copy, q], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new LegacyError('mp sqlite needs php with pdo_sqlite on PATH');
  if (r.status !== 0) throw new LegacyError((r.stderr || r.stdout).split('\n').filter((l) => /Exception|error/i.test(l)).slice(0, 5).join('\n') || 'query failed');
  const lines = r.stdout.split('\n').filter(Boolean);
  return [`${lines.length} row(s)`, ...cap(lines, Number(o.limit || 50), '--limit N')].join('\n');
}

// ---------- mp oracle ----------
const sh = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', cwd: REPO, maxBuffer: 64 * 1024 * 1024, ...opts });
const dockerOk = () => sh('docker', ['info'], { timeout: 20000 }).status === 0;
const envFile = (port) => path.join(MPDIR, `oracle-${port}.env`);

function ensureDocker() {
  if (dockerOk()) return 'docker ok';
  if (sh('bash', ['-lc', 'command -v dockerd']).status !== 0) throw new LegacyError('no Docker daemon and no dockerd binary; the oracle needs Docker (or PHP 8.5 + composer + yarn 1 for local mode, see oracle/legacy-runner/README.md)');
  fs.mkdirSync(path.join(MPDIR, 'logs'), { recursive: true });
  sh('bash', ['-lc', `nohup dockerd > ${JSON.stringify(path.join(MPDIR, 'logs', 'dockerd.log'))} 2>&1 &`]);
  for (let i = 0; i < 60; i++) { if (dockerOk()) return 'dockerd started'; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000); }
  throw new LegacyError('dockerd did not come up within 60 s; see .mp/logs/dockerd.log');
}

function ensureImage() {
  const image = process.env.ORACLE_IMAGE || 'grocy-oracle-legacy:latest';
  if (sh('docker', ['image', 'inspect', image]).status === 0) return 'image ok';
  // Docker Hub rate-limits anonymous pulls in cloud sandboxes (429): pull the bases from Google's mirror first.
  for (const img of ['library/php:8.5-cli-trixie', 'library/composer:2', 'docker/dockerfile:1']) {
    const name = img.replace(/^library\//, '');
    if (sh('docker', ['image', 'inspect', name]).status === 0) continue;
    if (sh('docker', ['pull', '-q', `mirror.gcr.io/${img}`], { timeout: 600000 }).status === 0) sh('docker', ['tag', `mirror.gcr.io/${img}`, name]);
  }
  const r = sh(path.join(RUNNER, 'build.sh'), [], { timeout: 1800000 });
  fs.writeFileSync(path.join(MPDIR, 'logs', 'oracle-build.log'), (r.stdout || '') + (r.stderr || ''));
  if (r.status !== 0) throw new LegacyError(`oracle image build failed; see .mp/logs/oracle-build.log\n${(r.stderr || '').split('\n').slice(-8).join('\n')}`);
  return 'image built';
}

function readEnv(port) {
  const f = envFile(port);
  if (!fs.existsSync(f)) throw new LegacyError(`no oracle on port ${port}; run mp oracle up [fixture] --port ${port}`);
  return Object.fromEntries(readText(f).split('\n').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/\\(.)/g, '$1')]));
}

/**
 * `mp oracle up [fixture|_fresh] [--port P] [--now "YYYY-MM-DD HH:MM:SS"] [--env GROCY_X=Y,...]`
 * `mp oracle api <METHOD> <path> [json] [--port P] [--full]` · `mp oracle down [--port P|--all]` · `mp oracle status`
 */
export function oracle(args, o = {}) {
  const [sub, ...rest] = args;
  const port = String(o.port || 8111);
  fs.mkdirSync(MPDIR, { recursive: true });
  if (sub === 'up') {
    const fx = rest[0] || 'edge';
    if (fx !== '_fresh' && !fixtures().includes(fx)) throw new LegacyError(`unknown fixture ${fx}; one of ${fixtures().join(', ')}, _fresh`);
    const steps = [ensureDocker(), ensureImage()];
    const env = { ...process.env, ORACLE_RUNNER: 'docker' };
    if (o.now) env.ORACLE_NOW = o.now;
    if (o.env) for (const kv of String(o.env).split(',')) { const [k, ...v] = kv.split('='); env[k] = v.join('='); }
    const r = sh(path.join(RUNNER, 'reset.sh'), [fx, port], { env, timeout: 300000 });
    if (r.status !== 0) throw new LegacyError(`reset.sh failed:\n${(r.stderr || '').split('\n').slice(-12).join('\n')}`);
    fs.writeFileSync(envFile(port), r.stdout);
    const e = readEnv(port);
    return `${steps.join(', ')}; legacy Grocy on ${e.ORACLE_BASE_URL} with fixture ${fx} (now ${e.ORACLE_NOW}, API key ${e.ORACLE_API_KEY}, user admin/admin).\nCall it: mp oracle api GET /objects/products   ·   mp oracle api POST /stock/products/1/consume '{"amount":1}'\nReset after writes: mp oracle up ${fx}${port !== '8111' ? ` --port ${port}` : ''}`;
  }
  if (sub === 'api') {
    const [method, p, body] = rest;
    if (!method || !p) throw new LegacyError('usage: mp oracle api <METHOD> <path> [json] [--port P] [--full]');
    const e = readEnv(port);
    const r = sh(path.join(RUNNER, 'api.sh'), body ? [method, p, body] : [method, p], { env: { ...process.env, ...e, ORACLE_PORT: port } });
    const status = (r.stderr.match(/HTTP (\d+)/) || [, '?'])[1];
    let out = r.stdout.trim();
    try {
      let j = JSON.parse(out);
      const pick = (x) => (o.cols && x && typeof x === 'object' ? Object.fromEntries(String(o.cols).split(',').map((c) => [c, x[c]])) : x);
      if (Array.isArray(j)) {
        j = j.map(pick);
        out = (!o.full && j.length > 20 ? [`[${j.length} items; first 20, --full for all]`, ...j.slice(0, 20).map((x) => JSON.stringify(x))] : j.map((x) => JSON.stringify(x))).join('\n');
      } else if (j && typeof j === 'object') out = Object.entries(pick(j)).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n');
      else out = JSON.stringify(j);
    } catch { /* not JSON */ }
    const lines = out.split('\n');
    return `HTTP ${status}\n${(o.full ? lines : cap(lines, 80, '--full')).join('\n')}`;
  }
  if (sub === 'down') {
    const r = sh(path.join(RUNNER, 'stop.sh'), [o.all ? '--all' : port]);
    if (o.all) for (const f of fs.readdirSync(MPDIR).filter((x) => /^oracle-\d+\.env$/.test(x))) fs.rmSync(path.join(MPDIR, f));
    else fs.rmSync(envFile(port), { force: true });
    return r.status === 0 ? 'oracle stopped' : `stop.sh: ${r.stderr.trim()}`;
  }
  if (sub === 'status' || !sub) {
    const envs = fs.readdirSync(MPDIR).filter((x) => /^oracle-\d+\.env$/.test(x));
    return envs.length ? envs.map((f) => { const e = readEnv(f.match(/\d+/)[0]); return `${e.ORACLE_BASE_URL} (now ${e.ORACLE_NOW})`; }).join('\n') : 'no oracle running; mp oracle up [fixture]';
  }
  throw new LegacyError('usage: mp oracle up [fixture] | api <METHOD> <path> [json] | down | status');
}

// ---------- mp page ----------
function uiRoutes() {
  const f = path.join(PLAN, 'reference', 'ui-routes.md');
  if (!fs.existsSync(f)) return [];
  const text = readText(f);
  const rows = [];
  let header = null;
  for (const l of text.split('\n')) {
    if (!l.startsWith('| ')) continue;
    const cells = l.slice(2, -2).split(' | ').map((x) => x.trim());
    if (cells[0] === 'Method') { header = cells; continue; }
    if (!header || /^-+$/.test(cells[0])) continue;
    const o = Object.fromEntries(header.map((h, i) => [h, (cells[i] || '').replace(/`/g, '')]));
    o.owner = (cells.at(-1).match(/\[([A-Za-z0-9-]+)\]/) || [, ''])[1];
    rows.push(o);
  }
  return rows;
}

const captureDirs = () => ['base', 'upgrades'].map((d) => path.join(ORACLE, 'ui-capture', d)).filter((d) => fs.existsSync(d));
const fixturesOk = () => fs.existsSync(FIX);
function captureNote(route) {
  const name = route.replace(/^\//, '').split('/')[0] || 'stockoverview';
  for (const d of captureDirs()) {
    const exact = path.join(d, `${name}.md`);
    if (fs.existsSync(exact)) return exact;
  }
  for (const d of captureDirs()) for (const f of fs.readdirSync(d)) {
    if (f.endsWith('.md') && readText(path.join(d, f)).split('\n')[0].trim() === `# ${route}`) return path.join(d, f);
  }
  return null;
}

/** Compact outline of a Blade view: form controls, includes, translated strings. */
export function bladeOutline(name) {
  const f = path.join(REPO, 'views', `${name}.blade.php`);
  if (!fs.existsSync(f)) return `(no views/${name}.blade.php)`;
  const t = readText(f);
  const out = [`views/${name}.blade.php (${t.split('\n').length} lines)`];
  const inc = [...t.matchAll(/@include\('([^']+)'/g)].map((m) => m[1]);
  if (inc.length) out.push(`includes: ${[...new Set(inc)].join(', ')}`);
  const ctrls = [];
  for (const m of t.matchAll(/<(input|select|textarea|button|a)\b([^>]*)>/g)) {
    const a = m[2];
    const id = (a.match(/\bid="([^"]+)"/) || [])[1];
    if (!id) continue;
    const type = (a.match(/\btype="([^"]+)"/) || [])[1];
    const flags = ['required', 'disabled', 'readonly', 'checked'].filter((x) => new RegExp(`\\b${x}\\b`).test(a));
    ctrls.push(`#${id} <${m[1]}${type ? ` ${type}` : ''}>${flags.length ? ` ${flags.join(' ')}` : ''}`);
  }
  if (ctrls.length) out.push(`controls (${ctrls.length}): ${[...new Set(ctrls)].join(' · ')}`);
  const strings = [...t.matchAll(/\$__t\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1]);
  if (strings.length) out.push(`strings: ${[...new Set(strings)].map((s) => `"${s}"`).join(', ')}`);
  return out.join('\n');
}

/** Compact outline of a view JS file: API calls, event bindings, functions, Grocy front-end settings used. */
export function jsOutline(name) {
  const f = path.join(REPO, 'public', 'viewjs', `${name}.js`);
  if (!fs.existsSync(f)) return `(no public/viewjs/${name}.js)`;
  const t = readText(f);
  const out = [`public/viewjs/${name}.js (${t.split('\n').length} lines; read a part with: sed -n 'A,Bp' public/viewjs/${name}.js)`];
  const lines = t.split('\n');
  const api = [], events = [], fns = [];
  lines.forEach((l, i) => {
    let m;
    if ((m = l.match(/Grocy\.Api\.(Get|Post|Put|Delete|UploadFile|DeleteFile)\(\s*([^,)]+)/))) api.push(`${i + 1}: ${m[1].toUpperCase()} ${m[2].trim()}`);
    if ((m = l.match(/\$\(([^)]*)\)\.on\(\s*'([^']+)'(?:\s*,\s*'([^']+)')?/))) events.push(`${i + 1}: ${m[1].trim()} ${m[2]}${m[3] ? ` ${m[3]}` : ''}`);
    else if ((m = l.match(/\$\(([^)]*)\)\.(click|change|keyup|keydown|submit|focus|blur)\(/))) events.push(`${i + 1}: ${m[1].trim()} ${m[2]}`);
    if ((m = l.match(/^\s*(?:Grocy\.Components\.\w+\.)?(\w+)\s*=\s*function\s*\(/) || l.match(/^\s*function\s+(\w+)\s*\(/))) fns.push(`${i + 1}: ${m[1]}`);
  });
  if (api.length) out.push(`API calls: ${api.join(' · ')}`);
  if (events.length) out.push(`events: ${cap(events, 60).join(' · ')}`);
  if (fns.length) out.push(`functions: ${fns.join(' · ')}`);
  const settings = [...new Set([...t.matchAll(/Grocy\.(UserSettings|FeatureFlags)\.(\w+)/g)].map((m) => `${m[1]}.${m[2]}`))];
  if (settings.length) out.push(`settings/flags: ${settings.join(', ')}`);
  const strings = [...new Set([...t.matchAll(/__t\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1]))];
  if (strings.length) out.push(`strings: ${strings.map((s) => `"${s}"`).join(', ')}`);
  return out.join('\n');
}

/** Legacy page routes a WP owns (from ui-routes.md "Owner WP"). */
export function routesOfWp(id) {
  return uiRoutes().filter((r) => r.owner === id && r.Method === 'GET');
}

/** `mp page <route|WP> [--outline]`: capture note + (with --outline) Blade/JS outlines, for one route or every page of a WP. */
export function page(args, o = {}) {
  const [q] = args;
  if (!q) return 'usage: mp page </route | WP id> [--no-outline]';
  const all = uiRoutes();
  const routes = /^(P\d-\d\d[a-z]?|FIX-\d+|ADD-\d+)$/.test(q) ? routesOfWp(q) : all.filter((r) => r['Legacy path'] === q || r['Legacy path'] === `/${q.replace(/^\//, '')}`);
  if (!routes.length) return `no legacy GET route matches ${q} (mp ref routes <term>)`;
  const out = [];
  for (const r of routes) {
    out.push(`## ${r['Legacy path']} → web/src/app/${r['Target file']} (${r.owner}; ${r['Legacy handler']})`);
    const note = captureNote(r['Legacy path']);
    if (note) out.push(`UI capture: ${path.relative(REPO, note)}`, readText(note).replace(/^# .*\n/, '').trim());
    else out.push('(no UI capture note)');
    if (!o.noOutline) {
      if (r['Blade view'] && r['Blade view'] !== '—') out.push('', bladeOutline(r['Blade view']));
      if (r['View JS'] && r['View JS'] !== '—') out.push('', jsOutline(r['View JS']));
    }
    out.push('');
  }
  return out.join('\n').trimEnd();
}

export { uiRoutes, captureNote, owns, parseStatus };

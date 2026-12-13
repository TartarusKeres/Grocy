// Core model of the migration plan: paths, settings, STATUS.md rows, WP files, dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const REPO = process.env.MP_ROOT ? path.resolve(process.env.MP_ROOT) : path.resolve(here, '../../..');
export const PLAN = path.join(REPO, 'migration-plan');
export const WPDIR = path.join(PLAN, 'work-packages');
export const STATUS_FILE = path.join(PLAN, 'STATUS.md');

export const STATUSES = ['todo', 'in-progress', 'review', 'blocked', 'done', 'split', 'abandoned'];
export const MODELS = ['haiku', 'sonnet', 'opus'];
export const EFFORTS = ['low', 'medium', 'high', 'xhigh'];
export const RELEASES = ['base', 'B1', 'B2', 'B3', 'B4', 'B5', 'C'];
export const SIZE_WEIGHT = { S: 1, M: 2, L: 3 };
// Model ids used by `mp launch`. Update when a newer generation ships.
export const MODEL_IDS = { haiku: 'claude-haiku-5-5', sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5' };

export const readText = (p) => fs.readFileSync(p, 'utf8');
export const rel = (p) => path.relative(REPO, p);
export const today = () => new Date().toISOString().slice(0, 10);
export const estTokens = (s) => Math.ceil(s.length / 4);

/** Normalise a model name or id ("claude-sonnet-5-5", "Sonnet") to a family. */
export function modelFamily(m) {
  if (!m) return null;
  const x = String(m).toLowerCase().match(/(haiku|sonnet|opus|fable|mythos)/);
  return x ? x[1] : null;
}

/** Project settings table in migration-plan/README.md. */
export function settings() {
  const s = readText(path.join(PLAN, 'README.md'));
  const get = (name, dflt) => {
    const m = s.match(new RegExp(`^\\| ${name} \\| \`?([^|\`]+)\`? \\|`, 'm'));
    return m ? m[1].trim() : dflt;
  };
  const [model, effort] = get('Agent tier', 'opus/xhigh').split('/').map((x) => x.trim());
  return { int: get('Integration branch', 'nextjs-migration'), mode: get('Merge mode', 'direct'), tier: { model, effort } };
}

/** Open `notes/HUMAN__<ID>__stuck-*.md` notes: a WP with one is skipped by `mp next` until the human resolves it. */
export function stuckNotes(id) {
  const dir = path.join(PLAN, 'notes');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.startsWith(`HUMAN__${id}__stuck`) && !/^- Status: (resolved|decided)/m.test(readText(path.join(dir, f))));
}

// ---------- STATUS.md ----------
const ROW_RE = /^\| \[([A-Za-z0-9-]+)\]\(([^)]+)\) \| (.*) \|\s*$/;

export function parseStatus(text = readText(STATUS_FILE)) {
  const lines = text.split('\n');
  const rows = [];
  let section = '';
  lines.forEach((line, i) => {
    if (line.startsWith('## ')) section = line.slice(3).trim();
    const m = line.match(ROW_RE);
    if (!m) return;
    const c = m[3].split(' | ').map((x) => x.trim());
    if (c.length !== 10) {
      rows.push({ id: m[1], file: m[2], bad: `expected 11 cells, found ${c.length + 1}`, lineNo: i, section });
      return;
    }
    const [title, size, model, effort, release, deps, status, owner, branch, updated] = c;
    rows.push({ id: m[1], file: m[2], title, size, model, effort, release, depsRaw: deps, status, owner, branch, updated, lineNo: i, section });
  });
  return { text, lines, rows, byId: Object.fromEntries(rows.map((r) => [r.id, r])) };
}

export function formatRow(r) {
  return `| [${r.id}](${r.file}) | ${r.title} | ${r.size} | ${r.model} | ${r.effort} | ${r.release} | ${r.depsRaw} | ${r.status} | ${r.owner} | ${r.branch} | ${r.updated} |`;
}

/** Return STATUS text with the given rows (by id) replaced; other lines untouched. */
export function withRows(st, changed) {
  const lines = st.lines.slice();
  for (const r of changed) lines[st.byId[r.id].lineNo] = formatRow(r);
  return lines.join('\n');
}

export const phaseOf = (id) => {
  const m = id.match(/^P(\d)-/);
  if (m) return Number(m[1]);
  if (id === 'GATE-1') return 1;
  if (id.startsWith('GATE-')) return 8;
  return 9; // FIX/ADD
};
export const isGate = (r) => r.id.startsWith('GATE-') || r.model === 'human';
export const subsOf = (st, id) => st.rows.filter((r) => r.id.length === id.length + 1 && r.id.startsWith(id) && /[a-z]$/.test(r.id));

/** Expanded direct dependencies (ids). `all P5` -> every live P5 row. Split parents expand to their sub-WPs. */
export function depsOf(st, r) {
  if (!r.depsRaw || r.depsRaw === '—') return [];
  const out = [];
  for (const tok of r.depsRaw.split(',').map((x) => x.trim()).filter(Boolean)) {
    const all = tok.match(/^all P(\d)$/);
    if (all) {
      for (const x of st.rows) if (phaseOf(x.id) === Number(all[1]) && x.id !== r.id && !['abandoned', 'split'].includes(x.status)) out.push(x.id);
    } else out.push(tok);
  }
  const exp = [];
  for (const d of out) {
    const row = st.byId[d];
    if (row && row.status === 'split') exp.push(...subsOf(st, d).map((s) => s.id));
    else exp.push(d);
  }
  return [...new Set(exp)];
}

export function isDone(st, id) {
  const r = st.byId[id];
  if (!r) return false;
  if (r.status === 'done') return true;
  if (r.status === 'split') {
    const subs = subsOf(st, id);
    return subs.length > 0 && subs.every((s) => isDone(st, s.id));
  }
  return false;
}

export const isLive = (r) => !['abandoned', 'split', 'done'].includes(r.status);

export function isReady(st, r) {
  return r.status === 'todo' && depsOf(st, r).every((d) => isDone(st, d));
}

/** Ready and not parked by an open stuck note. */
export const isPickable = (st, r) => isReady(st, r) && !isGate(r) && stuckNotes(r.id).length === 0;

export const releaseIdx = (r) => {
  const i = RELEASES.indexOf(r.release);
  return i < 0 ? 99 : i;
};

// ---------- graph metrics ----------
/** Live work graph: earliest wave, longest remaining path, critical path, transitive dependants. */
export function metrics(st, filter = () => true) {
  const live = st.rows.filter((r) => isLive(r) && filter(r));
  const ids = new Set(live.map((r) => r.id));
  const deps = Object.fromEntries(live.map((r) => [r.id, depsOf(st, r).filter((d) => ids.has(d))]));
  const w = (id) => (isGate(st.byId[id]) ? 1 : SIZE_WEIGHT[st.byId[id].size] || 2);
  const wave = {}, dist = {}, prev = {};
  const visiting = new Set();
  const visit = (id) => {
    if (id in wave) return;
    if (visiting.has(id)) throw new Error(`dependency cycle at ${id}`);
    visiting.add(id);
    let wv = 0, best = 0, bp = null;
    for (const d of deps[id]) {
      visit(d);
      wv = Math.max(wv, wave[d] + 1);
      if (dist[d] > best) { best = dist[d]; bp = d; }
    }
    wave[id] = wv; dist[id] = best + w(id); prev[id] = bp;
    visiting.delete(id);
  };
  live.forEach((r) => visit(r.id));
  let end = null;
  for (const id of ids) if (end === null || dist[id] > dist[end]) end = id;
  const critical = [];
  for (let x = end; x; x = prev[x]) critical.unshift(x);
  const dependants = Object.fromEntries([...ids].map((id) => [id, new Set()]));
  const rev = Object.fromEntries([...ids].map((id) => [id, []]));
  for (const id of ids) for (const d of deps[id]) rev[d].push(id);
  const collect = (id, acc) => { for (const x of rev[id]) if (!acc.has(x)) { acc.add(x); collect(x, acc); } return acc; };
  for (const id of ids) dependants[id] = collect(id, new Set());
  return { live, wave, dist, critical, criticalSet: new Set(critical), dependants, deps };
}

/** Ready WPs, ranked: release, critical path, transitive dependants, phase, id. */
export function rankedReady(st) {
  const m = metrics(st);
  const base = metrics(st, (r) => r.release === 'base');
  return st.rows
    .filter((r) => isReady(st, r))
    .map((r) => ({ r, crit: m.criticalSet.has(r.id) || base.criticalSet.has(r.id), unblocks: m.dependants[r.id]?.size || 0 }))
    .sort((a, b) => releaseIdx(a.r) - releaseIdx(b.r) || b.crit - a.crit || b.unblocks - a.unblocks || phaseOf(a.r.id) - phaseOf(b.r.id) || a.r.id.localeCompare(b.r.id));
}

// ---------- WP files ----------
export const wpPath = (st, id) => path.join(PLAN, st.byId[id].file);
export const wpText = (st, id) => readText(wpPath(st, id));

/** Split markdown into sections by heading level 2. Returns [{title, start, end, body}] plus preamble. */
export function sections(text, level = 2) {
  const lines = text.split('\n');
  const prefix = '#'.repeat(level) + ' ';
  const out = [];
  let cur = { title: '', start: 0, lines: [] };
  let fence = false;
  lines.forEach((l, i) => {
    if (l.startsWith('```')) fence = !fence;
    if (!fence && l.startsWith(prefix)) {
      out.push(cur);
      cur = { title: l.slice(prefix.length).trim(), start: i, lines: [l] };
    } else cur.lines.push(l);
  });
  out.push(cur);
  return out.map((s) => ({ ...s, body: s.lines.join('\n') }));
}

export function section(text, title, level = 2) {
  const t = title.toLowerCase();
  const all = sections(text, level);
  return all.find((s) => s.title.toLowerCase() === t) || all.find((s) => s.title.toLowerCase().startsWith(t)) || null;
}

/** Owns entries of a WP file: [{glob, exclude, handover, raw}] */
export function owns(text) {
  const s = section(text, 'Owns');
  if (!s) return [];
  const out = [];
  for (const l of s.lines) {
    const m = l.match(/^- `([^`]+)`(.*)$/);
    if (!m) continue;
    let glob = m[1].trim();
    const rest = m[2];
    let exclude = null;
    const ex = glob.match(/^(\S+)\s+\(except ([^)]+)\)$/);
    if (ex) { glob = ex[1]; exclude = ex[2].trim(); }
    if (glob === '—') continue;
    const entries = [glob];
    // "(+ siblings per ui-routes rules)": loading.tsx etc. and _components/** in the same folder
    if (/siblings/.test(rest)) {
      const dir = path.posix.dirname(glob);
      entries.push(`${dir}/*`, `${dir}/_components/**`);
    }
    const base = glob.replace(/\/\*\*$/, '');
    for (const g of entries) out.push({ glob: g, exclude: exclude ? `${base}/${exclude}` : null, handover: /handover/i.test(rest), raw: l });
  }
  return out;
}

export function globToRe(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') { re += '.*'; i++; if (glob[i + 1] === '/') i++; }
      else re += '[^/]*';
    } else if ('.+?^${}()|[]\\'.includes(c)) re += '\\' + c;
    else re += c;
  }
  return new RegExp('^' + re + '$');
}

export const matches = (file, entry) => globToRe(entry.glob).test(file) && !(entry.exclude && globToRe(entry.exclude).test(file));

/** Banner "Merged into [P2-01]" of an abandoned WP, or null. */
export const mergedInto = (text) => (text.match(/\*\*Merged into \[([A-Za-z0-9-]+)\]/) || [])[1] || null;

/** Header table value of a WP file (e.g. "Model"). */
export function headerValue(text, key) {
  const m = text.match(new RegExp(`^\\| ${key} \\| (.*) \\|$`, 'm'));
  return m ? m[1].trim() : null;
}

export function link(st, id, fromDir) {
  const r = st.byId[id];
  if (!r) return id;
  const target = path.join(PLAN, r.file);
  return `[${id}](${path.relative(fromDir, target).split(path.sep).join('/')})`;
}

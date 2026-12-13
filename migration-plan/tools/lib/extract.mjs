// Targeted extraction from large files, so agents never read them whole.
import fs from 'node:fs';
import path from 'node:path';
import { REPO, PLAN, readText, sections, parseStatus, mergedInto } from './plan.mjs';

// ---------- legacy-schema.sql ----------
let schemaCache = null;
export function schema() {
  if (schemaCache) return schemaCache;
  const text = readText(path.join(PLAN, 'reference/legacy-schema.sql'));
  const stmts = [];
  const lines = text.split('\n');
  let cur = null;
  for (const l of lines) {
    const m = l.match(/^CREATE\s+(?:UNIQUE\s+)?(TABLE|VIEW|TRIGGER|INDEX)\s+(?:IF NOT EXISTS\s+)?["`]?(\w+)/i);
    if (m && !cur) cur = { kind: m[1].toUpperCase(), name: m[2], lines: [] };
    if (cur) {
      cur.lines.push(l);
      const done = cur.kind === 'TRIGGER' ? /^END;\s*$/.test(l.trim()) : /;\s*$/.test(l);
      if (done) {
        cur.text = cur.lines.join('\n');
        const on = cur.text.match(/\bON\s+["`]?(\w+)/i);
        cur.on = cur.kind === 'TRIGGER' || cur.kind === 'INDEX' ? on && on[1] : null;
        stmts.push(cur);
        cur = null;
      }
    }
  }
  schemaCache = stmts;
  return stmts;
}

/** `mp sql name [name...]` ; `mp sql --list [kind]` ; `mp sql --on table` (triggers + indexes of a table) */
export function sql(args) {
  const all = schema();
  if (!args.length || args[0] === '--list') {
    const kind = (args[1] || '').toUpperCase();
    return all.filter((s) => !kind || s.kind === kind).map((s) => `${s.kind.padEnd(7)} ${s.name}${s.on ? ` (on ${s.on})` : ''}`).join('\n');
  }
  if (args[0] === '--on') {
    const t = args[1];
    return all.filter((s) => s.on === t).map((s) => s.text).join('\n\n') || `no triggers/indexes on ${t}`;
  }
  const out = [];
  for (const n of args) {
    const hit = all.filter((s) => s.name === n);
    if (!hit.length) {
      const near = all.filter((s) => s.name.includes(n)).map((s) => s.name).slice(0, 10);
      out.push(`-- ${n}: not found${near.length ? `; similar: ${near.join(', ')}` : ''}`);
    } else out.push(...hit.map((s) => s.text));
  }
  return out.join('\n\n');
}

// ---------- PHP ----------
const PHP_DIRS = ['services', 'controllers', 'helpers', 'middleware', 'plugins'];
function phpFiles() {
  const out = [];
  const walk = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.php')) out.push(p);
    }
  };
  PHP_DIRS.forEach((d) => walk(path.join(REPO, d)));
  out.push(path.join(REPO, 'routes.php'), path.join(REPO, 'app.php'));
  return out.filter((p) => fs.existsSync(p));
}

function findPhpFile(name) {
  if (name.includes('/') || name.endsWith('.php')) {
    const p = path.resolve(REPO, name);
    return fs.existsSync(p) ? p : null;
  }
  const files = phpFiles();
  return files.find((f) => path.basename(f, '.php') === name) || files.find((f) => new RegExp(`\\b(class|trait|interface)\\s+${name}\\b`).test(readText(f))) || null;
}

/** Extract `function <method>` with its doc comment, brace-matched. */
export function phpMethod(src, method) {
  const lines = src.split('\n');
  const idx = lines.findIndex((l) => new RegExp(`function\\s+&?${method}\\s*\\(`).test(l));
  if (idx < 0) return null;
  let start = idx;
  while (start > 0 && /^\s*(\*|\/\*\*|\/\/|#\[)/.test(lines[start - 1])) start--;
  let depth = 0, seen = false, end = idx;
  outer: for (let i = idx; i < lines.length; i++) {
    const l = lines[i];
    let q = null;
    for (let j = 0; j < l.length; j++) {
      const c = l[j];
      if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; }
      if (c === "'" || c === '"') { q = c; continue; }
      if (c === '/' && l[j + 1] === '/') break;
      if (c === '#') break;
      if (c === '{') { depth++; seen = true; }
      if (c === '}') { depth--; if (seen && depth === 0) { end = i; break outer; } }
      if (c === ';' && !seen) { end = i; break outer; } // abstract / interface method
    }
  }
  return { start: start + 1, end: end + 1, text: lines.slice(start, end + 1).join('\n') };
}

/** `mp php Class::method` | `mp php Class` (method list) | `mp php path/File.php::method` */
export function php(args) {
  if (!args.length) return 'usage: mp php <Class|path>[::method] ...';
  const out = [];
  for (const a of args) {
    const [name, method] = a.split('::');
    const file = findPhpFile(name);
    if (!file) { out.push(`// ${name}: no PHP file or class found`); continue; }
    const src = readText(file);
    const relp = path.relative(REPO, file);
    if (!method) {
      const lines = src.split('\n');
      const list = lines.map((l, i) => [i + 1, l]).filter(([, l]) => /\bfunction\s+\w+\s*\(/.test(l));
      out.push(`// ${relp} (${lines.length} lines): ${list.length} functions`, ...list.map(([n, l]) => `${String(n).padStart(5)}  ${l.trim()}`));
      continue;
    }
    const m = phpMethod(src, method);
    if (!m) out.push(`// ${relp}: function ${method} not found`);
    else out.push(`// ${relp}:${m.start}-${m.end}`, m.text);
  }
  return out.join('\n');
}

// ---------- markdown sections ----------
export function resolveDoc(name) {
  const cands = [path.resolve(PLAN, name), path.resolve(REPO, name), path.resolve(PLAN, name + '.md')];
  return cands.find((p) => fs.existsSync(p) && fs.statSync(p).isFile()) || null;
}

/** `mp section <file> [heading]`: print one section (any level), or list headings. Numeric heading "7" matches "## 7. ..." */
export function sectionCmd(args) {
  const [name, ...rest] = args;
  const file = name && resolveDoc(name);
  if (!file) return `no such file: ${name}`;
  const text = readText(file);
  const lines = text.split('\n');
  const heads = [];
  let fence = false;
  lines.forEach((l, i) => {
    if (l.startsWith('```')) fence = !fence;
    const m = !fence && l.match(/^(#{1,6}) (.*)$/);
    if (m) heads.push({ level: m[1].length, title: m[2].trim(), i });
  });
  const want = rest.join(' ').trim().toLowerCase();
  if (!want) return heads.map((h) => `${String(h.i + 1).padStart(5)}  ${'#'.repeat(h.level)} ${h.title}`).join('\n');
  const norm = (t) => t.toLowerCase().replace(/`/g, '');
  const h = heads.find((x) => norm(x.title) === want) || heads.find((x) => /^\d/.test(want) && norm(x.title).startsWith(want.replace(/\.$/, '') + '.')) || heads.find((x) => norm(x.title).startsWith(want)) || heads.find((x) => norm(x.title).includes(want));
  if (!h) return `no heading matching "${want}" in ${path.relative(REPO, file)}; run without a heading to list them`;
  const next = heads.find((x) => x.i > h.i && x.level <= h.level);
  return lines.slice(h.i, next ? next.i : lines.length).join('\n').trimEnd();
}

// ---------- reference tables ----------
const REF_ALIASES = { api: 'api-endpoints', endpoints: 'api-endpoints', routes: 'ui-routes', ui: 'ui-routes', tables: 'db-tables', views: 'db-views', triggers: 'db-triggers', perm: 'permissions', permissions: 'permissions', settings: 'config-settings', config: 'config-settings', usersettings: 'user-settings', services: 'services', components: 'frontend-components', deps: 'dependencies' };

export function ref(args) {
  const [name, ...terms] = args;
  const dir = path.join(PLAN, 'reference');
  const avail = fs.readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => f.slice(0, -3));
  if (!name) return `usage: mp ref <${avail.join('|')}> [filter terms...]\naliases: ${Object.keys(REF_ALIASES).join(', ')}`;
  const base = REF_ALIASES[name] || avail.find((a) => a === name) || avail.find((a) => a.startsWith(name));
  if (!base) return `unknown reference "${name}"; available: ${avail.join(', ')}`;
  const text = readText(path.join(dir, base + '.md'));
  const st = parseStatus();
  const dropped = new Set(st.rows.filter((r) => r.status === 'abandoned').map((r) => r.id));
  const merged = {};
  for (const id of dropped) {
    try { const t = readText(path.join(PLAN, st.byId[id].file)); const m = mergedInto(t); if (m) merged[id] = m; } catch { /* ignore */ }
  }
  const annotate = (l) => {
    const ids = [...l.matchAll(/\[(P\d-\d\d[a-z]?)\]/g)].map((x) => x[1]);
    const tags = ids.filter((id) => dropped.has(id)).map((id) => (merged[id] ? `now ${merged[id]}` : `dropped: ADR-011`));
    return tags.length ? `${l} ⟨${[...new Set(tags)].join('; ')}⟩` : l;
  };
  const lines = text.split('\n');
  if (!terms.length) {
    const heads = lines.filter((l) => /^#{1,3} /.test(l));
    const rows = lines.filter((l) => l.startsWith('| ') && !/^\|[-| ]+\|$/.test(l)).length;
    return `${base}.md: ${rows} table lines. Headings:\n${heads.join('\n')}\nFilter rows with: mp ref ${name} <term> [term...]`;
  }
  const ts = terms.map((t) => t.toLowerCase());
  const out = [];
  let header = null, lastHeaderPrinted = null;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith('|') && lines[i + 1] && /^\|[-:| ]+\|$/.test(lines[i + 1])) { header = l; continue; }
    if (!l.startsWith('| ') || /^\|[-:| ]+\|$/.test(l)) continue;
    const low = l.toLowerCase();
    if (ts.every((t) => low.includes(t))) {
      if (header && header !== lastHeaderPrinted) { out.push(header); lastHeaderPrinted = header; }
      out.push(annotate(l));
    }
  }
  return out.length ? out.join('\n') : `no rows in ${base}.md match: ${terms.join(' ')}`;
}

export { sections };

// ---------- Next.js docs bundled with the installed version (web/AGENTS.md asks agents to consult them) ----------
const NEXT_DOCS = path.join(REPO, 'web', 'node_modules', 'next', 'dist', 'docs');

/**
 * `mp nextdoc <terms...>`: the 8 best-matching doc files (path, title, size, matching headings).
 * `mp nextdoc <file.md> [heading]`: one section of a doc file (or its heading list).
 */
export function nextdoc(args) {
  if (!fs.existsSync(NEXT_DOCS)) return 'Next.js docs not installed yet: run mp setup';
  if (!args.length) return 'usage: mp nextdoc <terms...> | mp nextdoc <path/from/list.md> [heading]';
  if (/\.mdx?$/.test(args[0])) {
    const f = path.join(NEXT_DOCS, args[0].replace(/^.*?dist\/docs\//, ''));
    if (!fs.existsSync(f)) return `no such doc: ${args[0]}`;
    const lines = readText(f).split('\n');
    if (args.length === 1 && lines.length <= 150) return lines.join('\n');
    return sectionCmd([f, ...args.slice(1)]) + (args.length === 1 ? `\n(${lines.length} lines; print a section: mp nextdoc ${args[0]} <heading>)` : '');
  }
  const terms = args.map((t) => t.toLowerCase());
  const files = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.mdx?$/.test(e.name)) files.push(p); } };
  walk(NEXT_DOCS);
  const scored = [];
  for (const f of files) {
    const rel = path.relative(NEXT_DOCS, f).toLowerCase();
    const text = readText(f);
    const low = text.toLowerCase();
    const heads = text.split('\n').filter((l) => /^#{1,3} /.test(l));
    const title = (text.match(/^title: (.*)$/m) || text.match(/^# (.*)$/m) || [, rel])[1].replace(/^["']|["']$/g, '');
    let score = 0;
    for (const t of terms) {
      if (rel.includes(t)) score += 6;
      if (title.toLowerCase().includes(t)) score += 4;
      score += Math.min(3, heads.filter((h) => h.toLowerCase().includes(t)).length);
      score += Math.min(3, (low.match(new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length / 5);
    }
    if (terms.every((t) => low.includes(t) || rel.includes(t))) score += 5;
    if (/^(messages|community)\//.test(rel)) score -= 3;
    if (/^pages\//.test(rel)) score -= 4; // the app uses the App Router
    if (score > 0) scored.push({ rel: path.relative(NEXT_DOCS, f), title, score, lines: text.split('\n').length, heads: heads.filter((h) => terms.some((t) => h.toLowerCase().includes(t))).slice(0, 4) });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 8).map((x) => `${x.rel}  — ${x.title} (${x.lines} lines)${x.heads.length ? `\n    ${x.heads.join(' · ')}` : ''}`).join('\n') + '\nRead one: mp nextdoc <path> [heading]' || 'no match';
}

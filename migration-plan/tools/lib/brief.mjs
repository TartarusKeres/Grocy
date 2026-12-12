// `mp brief <ID>`: everything an agent needs to start a WP, and nothing else.
import fs from 'node:fs';
import path from 'node:path';
import { PLAN, parseStatus, depsOf, isDone, wpText, section, owns, readText, estTokens, mergedInto, subsOf } from './plan.mjs';
import { schema } from './extract.mjs';

export const BRIEF_BUDGET = 12000; // tokens
const HANDOFF_MAX_LINES = 60;

const isPlaceholder = (l) => /^_.*_$/.test(l.trim());
const content = (s) => (s ? s.lines.slice(1).filter((l) => !isPlaceholder(l)).join('\n').trim() : '');
const nonEmpty = (s) => content(s) !== '';
const cap = (text, n, hint) => {
  const l = text.split('\n');
  return l.length <= n ? text : l.slice(0, n).join('\n') + `\n… (${l.length - n} more lines: ${hint})`;
};

function convSections(ownList) {
  const g = ownList.map((o) => o.glob).join('\n');
  const want = ['General', 'Testing'];
  if (/src\/server\//.test(g)) want.push('Server code');
  if (/readmodels\//.test(g)) want.push('Read models');
  if (/hooks\//.test(g)) want.push('Hooks');
  if (/app\/api\//.test(g)) want.push('API route handlers');
  if (/src\/(components|features)|app\/\(/.test(g)) want.push('UI code');
  return want;
}

function recipeCards(ownList) {
  const g = ownList.map((o) => o.glob).join('\n');
  const cards = [];
  if (/readmodels\//.test(g)) cards.push('read-model');
  if (/hooks\//.test(g)) cards.push('hook');
  if (/app\/api\//.test(g)) cards.push('api-route');
  if (/app\/\(app\)|app\/\(public\)/.test(g)) cards.push('page');
  return cards;
}

function schemaNames(ownList) {
  const names = new Set();
  const known = new Set(schema().map((s) => s.name));
  for (const o of ownList) {
    let m;
    if ((m = o.glob.match(/readmodels\/(\w+)\.ts$/))) names.add(m[1]);
    else if ((m = o.glob.match(/hooks\/\w+\/(\w+)\.ts$/))) names.add(m[1]);
    else if ((m = o.glob.match(/db\/models\/(\w+)\.ts$/))) names.add(m[1]);
  }
  return [...names].filter((n) => known.has(n));
}

export function brief(id, { budget = BRIEF_BUDGET } = {}) {
  const st = parseStatus();
  const r = st.byId[id];
  if (!r) throw new Error(`unknown WP ${id}`);
  const text = wpText(st, id);
  const out = [];
  const push = (...x) => out.push(...x);

  const deps = depsOf(st, r);
  push(`# Brief ${id} · ${r.title}`, '');
  push(`Status ${r.status} · Size ${r.size} · Model ${r.model} · Effort ${r.effort} · Release ${r.release}`);
  push(`Depends on: ${deps.length ? deps.map((d) => `${d} (${isDone(st, d) ? 'done' : st.byId[d]?.status || '?'})`).join(', ') : '—'}`);
  push('Rules: CLAUDE.md (auto-loaded) + PROTOCOL sections on demand (`mp section PROTOCOL.md 7`). Do not read STATUS.md, PROTOCOL.md, legacy-schema.sql or large PHP files whole: use `mp`.', '');

  // own WP file
  const keep = ['Goal', 'Scope changes', 'Owns', 'Read first', 'Tasks', 'Out of scope', 'Acceptance criteria', 'Notes & pitfalls'];
  for (const k of keep) {
    const s = section(text, k);
    if (s && s.lines.slice(1).some((l) => l.trim())) push(s.body.replace(/^While this WP[^\n]*\n\n?/m, '').trimEnd(), '');
  }
  for (const k of ['Handoff notes', 'Work log']) {
    const s = section(text, k);
    if (nonEmpty(s)) push(`## Your own ${k.toLowerCase()} (resuming)`, content(s), '');
  }

  // merged and parent scope
  for (const x of st.rows.filter((y) => y.status === 'abandoned')) {
    const t = readText(path.join(PLAN, x.file));
    if (mergedInto(t) !== id) continue;
    push(`## Merged scope from ${x.id} (ADR-011: integration tests instead of golden files)`);
    for (const k of ['Goal', 'Tasks']) {
      const s = section(t, k);
      if (s) push(s.lines.slice(1).filter((l) => !/oracle\/(scenarios|golden)|scenario \+ golden/.test(l) || l.startsWith('- [ ] `')).map((l) => l.replace(/ - scenario \+ golden recorded against PHP, verified against Next\.js/, '')).join('\n').trim());
    }
    push('');
  }
  const parentId = /[a-z]$/.test(id) ? id.slice(0, -1) : null;
  if (parentId && st.byId[parentId]) {
    const t = wpText(st, parentId);
    push(`## Parent ${parentId} background (split; your Goal/Tasks above take precedence)`);
    for (const k of ['Goal', 'Tasks', 'Notes & pitfalls']) {
      const s = section(t, k);
      if (s && s.lines.slice(1).some((l) => l.trim())) push(`### ${k}`, s.lines.slice(1).join('\n').trim());
    }
    push('');
  }

  // dependency handoffs
  push('## Dependency handoff notes');
  for (const d of deps) {
    const dr = st.byId[d];
    if (!dr || d.startsWith('GATE-')) continue;
    const s = section(wpText(st, d), 'Handoff notes');
    const body = content(s);
    push(`### ${d} · ${dr.title}`, body ? cap(body, HANDOFF_MAX_LINES, `mp section ${dr.file} "Handoff notes"`) : '_(none written)_', '');
  }

  // notes
  const notesDir = path.join(PLAN, 'notes');
  const mine = (fs.existsSync(notesDir) ? fs.readdirSync(notesDir) : []).filter((f) => f.startsWith(`${id}__`) || (parentId && f.startsWith(`${parentId}__`)));
  const open = mine.filter((f) => !/^- Status: resolved/m.test(readText(path.join(notesDir, f))));
  push('## Open notes addressed to this WP');
  if (!open.length) push('_(none)_');
  for (const f of open) push(`### notes/${f}`, readText(path.join(notesDir, f)).trim(), '');
  push('');
  const digest = path.join(notesDir, 'DIGEST.md');
  if (fs.existsSync(digest)) push('## Notes to ALL (digest)', readText(digest).replace(/^# .*\n/, '').trim(), '');

  // conventions + recipe cards
  const ownList = owns(text);
  const conv = readText(path.join(PLAN, 'architecture/conventions.md'));
  push('## Conventions (relevant sections)');
  for (const w of convSections(ownList)) {
    const s = section(conv, w);
    if (s) push(s.body.trim(), '');
  }
  for (const c of recipeCards(ownList)) {
    const f = path.join(PLAN, 'architecture/recipes', `${c}.md`);
    if (fs.existsSync(f)) push(`## Pattern card: ${c}`, readText(f).replace(/^# .*\n/, '').trim(), '');
  }

  // legacy SQL: the P1-02 stubs already carry it in their headers
  const names = schemaNames(ownList);
  if (names.length) push('## Legacy SQL', `The legacy SQL of each owned read model / hook is in the header of its stub file (tables: \`TABLE_SCHEMA\` in @/server/contracts/legacy-schema). For anything else: mp sql <name> | mp sql --on <table>. Owned objects: ${names.join(', ')}`, '');

  let s = out.join('\n').replace(/\n{3,}/g, '\n\n');
  const tok = estTokens(s);
  const over = tok > budget;
  s += `\n---\nBrief ≈ ${tok} tokens (budget ${budget}).${over ? ' OVER BUDGET: if the work itself is as large as the brief, split the WP before starting (PROTOCOL 8.1).' : ''}\n`;
  return { text: s, tokens: tok, over };
}

export { subsOf };

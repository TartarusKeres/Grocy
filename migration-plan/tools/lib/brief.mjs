// `mp brief <ID>`: everything an agent needs to start a WP, and nothing else.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { REPO, PLAN, parseStatus, depsOf, isDone, wpText, section, owns, readText, estTokens, mergedInto, subsOf } from './plan.mjs';
import { schema } from './extract.mjs';
import { routesOfWp, captureNote } from './legacy.mjs';

const LOOP = [
  '**Loop:** implement on this branch → `mp check --related` while working (`mp test <file>` for one test) → `mp handoff <<\'EOF\' … EOF` → `mp done --tick --log "<what was done>"` → `mp next` if your context is under ~40 %, else report and stop.',
  '**Legacy answers:** `mp page`, `mp php Class::method`, `mp sql`, `mp fixture`, `mp sqlite`, `mp oracle` (never read big legacy files whole). **Never wait for the human:** `mp decide`; files of done WPs: `mp adopt`; other WPs: `mp note`. Rules: CLAUDE.md, `mp section PROTOCOL.md <n>`.',
];

/** Read-first bullets without the boilerplate the brief already contains; big legacy files get their mp command. */
function readFirst(s, id) {
  const out = [];
  for (const l of s.lines.slice(1)) {
    if (/PROTOCOL\.md\]|conventions\.md\]|handoff notes of every dependency/.test(l)) continue;
    let m;
    let x = l;
    if ((m = l.match(/`services\/(\w+)\.php`/))) x = `${l} → \`mp php ${m[1]}\``;
    else if ((m = l.match(/`(?:controllers|helpers|middleware)\/(?:\w+\/)*(\w+)\.php`/))) x = `${l} → \`mp php ${m[1]}\``;
    else if (/`views\/|`public\/viewjs\/|oracle\/ui-capture/.test(l)) x = `${l} → \`mp page ${id}\``;
    else if ((m = l.match(/`?migration-plan\/reference\/([\w-]+)\.md`?/)) && m[1] !== 'legacy-schema') x = `${l} → \`mp ref ${m[1]} <terms>\``;
    out.push(x);
  }
  return out.join('\n').trim();
}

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
  push(`Status ${r.status} · Size ${r.size} · Release ${r.release} · Branch ${r.branch}`);
  push(`Depends on: ${deps.length ? deps.map((d) => `${d} (${isDone(st, d) ? 'done' : st.byId[d]?.status || '?'})`).join(', ') : '—'}`);
  push(...LOOP, '');

  // own WP file
  const keep = ['Goal', 'Scope changes', 'Owns', 'Read first', 'Tasks', 'Out of scope', 'Acceptance criteria', 'Notes & pitfalls'];
  for (const k of keep) {
    const s = section(text, k);
    if (!s || !s.lines.slice(1).some((l) => l.trim())) continue;
    if (k === 'Read first') { const b = readFirst(s, id); if (b) push('## Read first (only if needed)', b, ''); continue; }
    push(s.body.replace(/^While this WP[^\n]*\n\n?/m, '').trimEnd(), '');
  }
  const stubs = spawnSync('git', ['grep', '-l', `Not implemented (WP ${id})`, '--', 'web'], { cwd: REPO, encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
  if (stubs.length) push(`## Stub files to replace (${stubs.length}; keep the \`Owner WP:\` header line, remove the stub marker)`, stubs.length > 60 ? `${stubs.slice(0, 60).join('\n')}\n… (${stubs.length - 60} more: git grep -l "Not implemented (WP ${id})" -- web)` : stubs.join('\n'), '');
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

  // legacy pages owned by this WP: UI capture notes inline (outlines on demand)
  const routes = routesOfWp(id);
  if (routes.length) {
    push(`## Legacy pages (UI capture notes; Blade controls and view-JS API calls/events: \`mp page ${id}\`)`);
    for (const rt of routes) {
      const note = captureNote(rt['Legacy path']);
      push(`### ${rt['Legacy path']} → web/src/app/${rt['Target file']}`, note ? cap(readText(note).replace(/^# .*\n/, '').trim(), 45, `mp page ${rt['Legacy path']}`) : '_(no capture note)_', '');
    }
  }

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

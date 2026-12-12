// `mp graph`: regenerate every derived table and graph from STATUS.md (the single source of truth).
import fs from 'node:fs';
import path from 'node:path';
import { PLAN, WPDIR, RELEASES, parseStatus, depsOf, metrics, phaseOf, isGate, readText, link, subsOf } from './plan.mjs';

const START = '<!-- mp:generated:start (do not edit by hand; run `mp graph`) -->';
const END = '<!-- mp:generated:end -->';
const RELEASE_TITLES = { base: 'Base version', B1: 'B1 · Files & pictures', B2: 'B2 · Recipes & meal plan', B3: 'B3 · Chores', B4: 'B4 · Barcode extras', B5: 'B5 · Runtime behaviours', C: 'C · Hardening & cutover' };

const tokens = (r) => (r.depsRaw && r.depsRaw !== '—' ? r.depsRaw.split(',').map((x) => x.trim()).filter(Boolean) : []);
const depLinks = (st, r, fromDir) => (tokens(r).length ? tokens(r).map((t) => (st.byId[t] ? link(st, t, fromDir) : t)).join(', ') : '—');
const nodeId = (id) => id.replace(/-/g, '_');
const short = (t) => (t.length > 40 ? t.slice(0, 40) : t).replace(/"/g, "'");

function directDependants(st) {
  const out = Object.fromEntries(st.rows.map((r) => [r.id, new Set()]));
  for (const x of st.rows) {
    if (x.status === 'abandoned') continue;
    for (const t of tokens(x)) {
      const all = t.match(/^all P(\d)$/);
      const targets = all ? st.rows.filter((y) => phaseOf(y.id) === Number(all[1]) && y.id !== x.id).map((y) => y.id) : [t];
      for (const id of targets) {
        if (!out[id]) continue;
        out[id].add(x.id);
        for (const s of subsOf(st, id)) out[s.id].add(x.id);
      }
    }
  }
  return out;
}

function replaceSection(text, heading, body) {
  const lines = text.split('\n');
  const i = lines.findIndex((l) => l.startsWith('## ') && l.slice(3).startsWith(heading));
  if (i < 0) return text.trimEnd() + `\n\n## ${heading}\n\n${body.trim()}\n`;
  let j = lines.findIndex((l, k) => k > i && l.startsWith('## '));
  if (j < 0) j = lines.length;
  return [...lines.slice(0, i + 1), '', body.trim(), '', ...lines.slice(j)].join('\n').replace(/\n{3,}/g, '\n\n');
}

function replaceMarked(text, body) {
  const a = text.indexOf(START), b = text.indexOf(END);
  if (a < 0 || b < 0) return text.trimEnd() + `\n\n${START}\n${body.trim()}\n${END}\n`;
  return text.slice(0, a) + `${START}\n${body.trim()}\n` + text.slice(b);
}

function mermaid(st, rows) {
  const ids = new Set(rows.map((r) => r.id));
  const out = ['```mermaid', 'flowchart LR'];
  for (const r of rows) out.push(`  ${nodeId(r.id)}["${r.id}<br/>${short(r.title)}"]${r.status === 'done' ? ':::done' : ''}`);
  for (const r of rows) for (const d of depsOf(st, r)) out.push(`  ${nodeId(d)} --> ${nodeId(r.id)}`);
  out.push('  classDef done fill:#d4edda,stroke:#5a5;');
  out.push('```');
  return { text: out.join('\n'), ids };
}

function wavesTable(st, m) {
  const byWave = {};
  for (const r of m.live) (byWave[m.wave[r.id]] ||= []).push(r.id);
  const rows = Object.keys(byWave).map(Number).sort((a, b) => a - b).map((w) => `| ${w} | ${byWave[w].sort().join(', ')} |`);
  return ['| Wave | Ready WPs (earliest, unlimited agents) |', '|---|---|', ...rows].join('\n');
}

export function generate({ check = false } = {}) {
  const st = parseStatus();
  const changed = [];
  const put = (file, next) => {
    const prev = fs.existsSync(file) ? readText(file) : '';
    if (prev !== next) { changed.push(path.relative(PLAN, file)); if (!check) fs.writeFileSync(file, next); }
  };
  const dependants = directDependants(st);

  // 1. WP headers
  for (const r of st.rows) {
    const file = path.join(PLAN, r.file);
    if (!fs.existsSync(file)) continue;
    let t = readText(file);
    const unb = [...dependants[r.id]].sort().map((id) => link(st, id, WPDIR));
    t = t.replace(/^\| Depends on \|.*\|$/m, `| Depends on | ${depLinks(st, r, WPDIR)} |`);
    t = t.replace(/^\| Unblocks \|.*\|$/m, `| Unblocks | ${unb.length ? unb.join(', ') : '—'} |`);
    put(file, t);
  }

  // 2. phase files
  const phaseDir = path.join(PLAN, 'phases');
  for (const f of fs.readdirSync(phaseDir).filter((x) => /^phase-\d/.test(x))) {
    const n = Number(f.match(/^phase-(\d)/)[1]);
    const rows = st.rows.filter((r) => phaseOf(r.id) === n && r.section !== 'Fixes & discovered work');
    const table = ['| WP | Title | Size | Model | Effort | Release | Status | Depends on |', '|---|---|---|---|---|---|---|---|',
      ...rows.map((r) => `| ${link(st, r.id, phaseDir)} | ${r.title} | ${r.size} | ${r.model} | ${r.effort} | ${r.release} | ${r.status} | ${depLinks(st, r, phaseDir)} |`)].join('\n');
    const g = mermaid(st, rows.filter((r) => !['abandoned', 'split'].includes(r.status)));
    let t = readText(path.join(phaseDir, f));
    t = replaceSection(t, 'Work packages', `${START}\n${table}\n\nDropped and merged WPs keep their row with status \`abandoned\` ([ADR-011](../decisions/ADR-011-scope-reduction.md)).\n${END}`);
    t = replaceSection(t, 'Dependency graph', `${START}\nLive and done WPs of this phase; arrows come from dependencies (split parents are expanded to their sub-WPs).\n\n${g.text}\n${END}`);
    t = t.replace(/^## Dependency graph.*$/m, '## Dependency graph (within and into this phase)');
    put(path.join(phaseDir, f), t);
  }

  // 3. phases/README.md: critical path and waves
  const all = metrics(st);
  const base = metrics(st, (r) => r.release === 'base');
  const cp = (m) => (m.critical.length ? m.critical.map((id) => `\`${id}\``).join(' → ') + `  (weight ${m.dist[m.critical.at(-1)]}; S=1, M=2, L=3, gates=1)` : '_(nothing left)_');
  const readme = path.join(phaseDir, 'README.md');
  let pr = readText(readme);
  pr = replaceSection(pr, 'Critical path', `${START}\nLongest remaining dependency chain, weighted by size. Staff these first; \`mp ready\` already ranks them first.\n\n**Base version:** ${cp(base)}\n\n**Everything remaining:** ${cp(all)}\n${END}`);
  pr = replaceSection(pr, 'Waves', `${START}\nEarliest possible start of each remaining WP, assuming unlimited agents. Wave 0 is ready now (or waits only on a human gate).\n\n**Base version**\n\n${wavesTable(st, base)}\n\n**Everything remaining**\n\n${wavesTable(st, all)}\n${END}`);
  pr = pr.replace(/^## Waves.*$/m, '## Waves (earliest possible start, assuming unlimited agents)');
  put(readme, pr);

  // 4. RELEASES.md
  const relFile = path.join(PLAN, 'RELEASES.md');
  if (fs.existsSync(relFile)) {
    const parts = [];
    for (const rl of RELEASES) {
      const rows = st.rows.filter((r) => r.release === rl && r.status !== 'split');
      if (!rows.length) continue;
      const work = rows.filter((r) => !isGate(r));
      const left = work.filter((r) => r.status !== 'done');
      const mix = {};
      for (const r of left) mix[r.model] = (mix[r.model] || 0) + 1;
      const sizes = { S: 0, M: 0, L: 0 };
      for (const r of left) sizes[r.size] = (sizes[r.size] || 0) + 1;
      parts.push(`### ${RELEASE_TITLES[rl] || rl}\n\n${left.length} of ${work.length} WPs left (S ${sizes.S} · M ${sizes.M} · L ${sizes.L}; ${Object.entries(mix).map(([k, v]) => `${k} ${v}`).join(' · ') || '—'}).\n\n| WP | Title | Size | Model | Effort | Status |\n|---|---|---|---|---|---|\n${rows.map((r) => `| ${link(st, r.id, PLAN)} | ${r.title} | ${r.size} | ${r.model} | ${r.effort} | ${r.status} |`).join('\n')}`);
    }
    const dropped = st.rows.filter((r) => r.status === 'abandoned');
    parts.push(`### Dropped or merged (ADR-011)\n\n${dropped.map((r) => link(st, r.id, PLAN)).join(', ')}`);
    put(relFile, replaceMarked(readText(relFile), parts.join('\n\n')));
  }
  return changed;
}

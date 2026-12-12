// `mp lint`: consistency checks for the plan (run in CI) and `mp digest` / `mp note`.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { REPO, PLAN, STATUSES, MODELS, EFFORTS, RELEASES, parseStatus, depsOf, metrics, isGate, releaseIdx, readText, headerValue, owns, modelFamily, today, globToRe } from './plan.mjs';
import { generate } from './generate.mjs';

export function lint({ commits = null } = {}) {
  const errors = [], warnings = [];
  const st = parseStatus();
  const E = (m) => errors.push(m), W = (m) => warnings.push(m);
  const seen = new Set();
  for (const r of st.rows) {
    if (r.bad) { E(`${r.id}: ${r.bad}`); continue; }
    if (seen.has(r.id)) E(`${r.id}: duplicate row`);
    seen.add(r.id);
    if (!STATUSES.includes(r.status)) E(`${r.id}: unknown status "${r.status}"`);
    if (!['S', 'M', 'L'].includes(r.size)) E(`${r.id}: size must be S, M or L`);
    const live = !['done', 'abandoned', 'split'].includes(r.status);
    if (live && !isGate(r)) {
      if (!MODELS.includes(r.model)) E(`${r.id}: model must be one of ${MODELS.join('/')} (is "${r.model}")`);
      if (!EFFORTS.includes(r.effort)) E(`${r.id}: effort must be one of ${EFFORTS.join('/')} (is "${r.effort}")`);
    }
    if (live && !RELEASES.includes(r.release)) E(`${r.id}: release must be one of ${RELEASES.join('/')}`);
    if (['in-progress', 'review', 'blocked'].includes(r.status) && (r.owner === '—' || r.branch === '—')) E(`${r.id}: ${r.status} needs owner and branch`);
    const file = path.join(PLAN, r.file);
    if (!fs.existsSync(file)) { E(`${r.id}: WP file ${r.file} missing`); continue; }
    const t = readText(file);
    if (!t.startsWith(`# ${r.id} · `)) W(`${r.id}: WP file title does not start with "# ${r.id} · "`);
    for (const [k, v] of [['Size', r.size], ['Model', r.model], ['Effort', r.effort], ['Release', r.release]]) {
      const hv = headerValue(t, k);
      if (hv === null) E(`${r.id}: WP header has no ${k} row`);
      else if (hv.split(/\s/)[0] !== v) E(`${r.id}: WP header ${k} "${hv}" differs from STATUS "${v}"`);
    }
    for (const d of depsOf(st, r)) {
      const dr = st.byId[d];
      if (!dr) { E(`${r.id}: depends on unknown ${d}`); continue; }
      if (r.status === 'abandoned') continue;
      if (dr.status === 'abandoned') E(`${r.id}: depends on abandoned ${d}`);
      if (live && releaseIdx(dr) > releaseIdx(r) && dr.status !== 'done') E(`${r.id} (${r.release}) depends on ${d} from a later release (${dr.release})`);
    }
  }
  try { metrics(st); } catch (e) { E(e.message); }

  // ownership overlaps between live WPs (handover lines are intentional)
  const entries = [];
  for (const r of st.rows.filter((x) => !['abandoned', 'split', 'done'].includes(x.status))) {
    for (const o of owns(readText(path.join(PLAN, r.file)))) if (!o.handover) entries.push({ id: r.id, g: o.glob });
  }
  const lit = (g) => !g.includes('*');
  const pre = (g) => g.slice(0, g.indexOf('*'));
  const overlap = (a, b) => {
    if (a === b) return true;
    if (lit(b)) return globToRe(a).test(b);
    if (lit(a)) return globToRe(b).test(a);
    const deepA = a.endsWith('/**'), deepB = b.endsWith('/**');
    if (deepA && pre(b).startsWith(pre(a))) return true;
    if (deepB && pre(a).startsWith(pre(b))) return true;
    return pre(a) === pre(b);
  };
  for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
    const a = entries[i], b = entries[j];
    if (a.id !== b.id && overlap(a.g, b.g)) E(`ownership overlap: ${a.id} \`${a.g}\` vs ${b.id} \`${b.g}\``);
  }

  const stale = generate({ check: true });
  if (stale.length) E(`generated content is stale (run mp graph): ${stale.join(', ')}`);

  if (commits) {
    const log = execFileSync('git', ['log', '--format=%H%x00%s%x00%b%x1e', commits], { cwd: REPO, encoding: 'utf8' });
    for (const rec of log.split('\x1e').map((x) => x.trim()).filter(Boolean)) {
      const [sha, subject, body] = rec.split('\x00');
      const m = subject.match(/^plan: claim (\S+)/);
      if (!m) continue;
      const tr = Object.fromEntries([...body.matchAll(/^(\w+): (.+)$/gm)].map((x) => [x[1], x[2].trim()]));
      let row;
      try { row = parseStatus(execFileSync('git', ['show', `${sha}:migration-plan/STATUS.md`], { cwd: REPO, encoding: 'utf8' })).byId[m[1]]; } catch { row = null; }
      if (!tr.Model || !tr.Effort) E(`${sha.slice(0, 8)} claim ${m[1]}: missing Model/Effort trailers (claim with mp claim)`);
      else if (row && (modelFamily(tr.Model) !== row.model || tr.Effort !== row.effort)) E(`${sha.slice(0, 8)} claim ${m[1]}: claimed as ${tr.Model}/${tr.Effort} but sized ${row.model}/${row.effort}`);
    }
  }
  return { errors, warnings };
}

// ---------- notes ----------
export function digest({ check = false } = {}) {
  const dir = path.join(PLAN, 'notes');
  const files = fs.readdirSync(dir).filter((f) => f.startsWith('ALL__')).sort();
  const parts = ['# Notes to ALL (digest)', '', '_Generated by `mp digest` from `notes/ALL__*.md`; included in every `mp brief`. Read a full note only if a line below concerns your WP._', ''];
  const resolved = [];
  for (const f of files) {
    const t = readText(path.join(dir, f));
    if (/^- Status: resolved/m.test(t)) { resolved.push(`notes/${f}`); continue; }
    const title = (t.match(/^# (.*)$/m) || [, f])[1];
    const date = (t.match(/^- Date: (.*)$/m) || [, '?'])[1];
    const from = (t.match(/^- From: (.*)$/m) || [, '?'])[1];
    const m = t.match(/## Request \/ information\n([\s\S]*?)(\n## |$)/);
    let body = (m ? m[1] : t.replace(/^[\s\S]*?\n## [^\n]*\n/, '')).trim().split('\n');
    if (body.length > 25) body = [...body.slice(0, 25), `… (${body.length - 25} more lines in notes/${f})`];
    parts.push(`## ${title}`, `_${from}, ${date} · notes/${f}_`, '', body.join('\n'), '');
  }
  if (resolved.length) parts.push('## Resolved or superseded (skip)', '', ...resolved.map((r) => `- ${r}`), '');
  const out = parts.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  const file = path.join(dir, 'DIGEST.md');
  const prev = fs.existsSync(file) ? readText(file) : '';
  if (!check && prev !== out) fs.writeFileSync(file, out);
  return prev !== out;
}

export function note(to, slug, { from, urgency = 'fyi', title } = {}) {
  if (!to || !slug || !from) throw new Error('usage: mp note <TO> <slug> --from <ID> [--urgency blocking|soon|fyi] [--title "..."]');
  const file = path.join(PLAN, 'notes', `${to}__${from}__${slug}.md`);
  if (fs.existsSync(file)) throw new Error(`${path.relative(REPO, file)} exists`);
  fs.writeFileSync(file, `# ${title || slug.replace(/-/g, ' ')}\n\n- To: ${to}\n- From: ${from}\n- Date: ${today()}\n- Status: open\n- Urgency: ${urgency}\n\n## Context\n\n## Request / information\n\n## Resolution\n`);
  return path.relative(REPO, file);
}

// Git workflow commands: claim, done, release, block, resume, touch, owns-check, check.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { REPO, PLAN, STATUS_FILE, settings, parseStatus, withRows, depsOf, isDone, isReady, isGate, isPickable, rankedReady, stuckNotes, today, wpText, owns, matches, section, readText } from './plan.mjs';
import { brief, BRIEF_BUDGET } from './brief.mjs';
import { exec, ensureSetup, setupBackground, condense, logFile, toolEnv, EnvError } from './env.mjs';
import { digest } from './lint.mjs';

export class MpError extends Error { constructor(msg, code = 1) { super(msg); this.code = code; } }

const git = (args, opts = {}) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();
/** Paths from git status --porcelain (untrimmed, so the status columns stay aligned). */
const porcelain = () => execFileSync('git', ['status', '--porcelain'], { cwd: REPO, encoding: 'utf8' }).split('\n').filter(Boolean).map((l) => l.slice(3).replace(/^.* -> /, '').replace(/^"|"$/g, ''));
const gitOk = (args) => spawnSync('git', args, { cwd: REPO, encoding: 'utf8' }).status === 0;
const MPDIR = path.join(REPO, '.mp');
const mpFile = (n) => path.join(MPDIR, n);

export function agentId(given) {
  fs.mkdirSync(MPDIR, { recursive: true });
  const f = mpFile('agent-id');
  if (given) { if (!fs.existsSync(f)) fs.writeFileSync(f, given + '\n'); return given; }
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8').trim();
  const id = `agent-${crypto.randomBytes(2).toString('hex')}`;
  fs.writeFileSync(f, id + '\n');
  return id;
}

/** STATUS as it is on origin/$INT right now (WP branches carry a stale copy). */
export function liveStatus() {
  const { int } = settings();
  gitOk(['fetch', '-q', 'origin', int]);
  try { return parseStatus(execFileSync('git', ['show', `origin/${int}:migration-plan/STATUS.md`], { cwd: REPO, encoding: 'utf8' })); } catch { return parseStatus(); }
}

function ensureClean() {
  const dirty = git(['status', '--porcelain', '--untracked-files=no']);
  if (dirty) throw new MpError(`working tree has uncommitted changes; commit or stash them first:\n${dirty}`);
}

function syncInt(int) {
  git(['fetch', '-q', 'origin', int]);
  git(['checkout', '-q', int]);
  if (!gitOk(['merge', '-q', '--ff-only', `origin/${int}`])) throw new MpError(`${int} has local commits that are not on origin; push or reset them first`);
}

/**
 * Apply `mutate(st)` -> {rows, message, trailers} to STATUS.md on the integration branch,
 * commit and push. On a rejected push, drop our commit, re-sync and re-apply (mutate re-validates).
 */
function updateStatusOnInt(mutate, { tries = 4, extraFiles = () => [] } = {}) {
  const { int } = settings();
  ensureClean();
  for (let attempt = 1; attempt <= tries; attempt++) {
    syncInt(int);
    const st = parseStatus();
    const res = mutate(st);
    fs.writeFileSync(STATUS_FILE, withRows(st, res.rows));
    const files = [path.relative(REPO, STATUS_FILE), ...extraFiles()];
    git(['add', ...files]);
    const msg = [res.message, '', ...Object.entries(res.trailers || {}).map(([k, v]) => `${k}: ${v}`)].join('\n');
    git(['commit', '-q', '-m', msg]);
    if (gitOk(['push', '-q', 'origin', int])) return res;
    git(['reset', '-q', '--hard', `origin/${int}`]);
    if (attempt === tries) throw new MpError(`push to ${int} rejected ${tries} times; try again later`);
  }
}

const slugify = (t) => t.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 4).join('-');

/** Claim one WP (single agent tier: every WP is sized for settings().tier; --model/--effort are accepted and ignored). */
export function claim(id, o = {}) {
  const { tier } = settings();
  const agent = agentId(o.agent);
  const pre = parseStatus();
  const pr = pre.byId[id];
  if (!pr) throw new MpError(`unknown WP ${id}`);
  if (isGate(pr)) throw new MpError(`${id} is a human gate; agents never claim it`);
  const held = pre.rows.find((r) => r.owner === agent && ['in-progress', 'blocked'].includes(r.status) && r.id !== id);
  if (held) throw new MpError(`${agent} already holds ${held.id} (${held.status}); finish (mp done) or release it first`);
  const stuck = stuckNotes(id);
  if (stuck.length && !o.force) throw new MpError(`${id} is parked by an open note: notes/${stuck[0]} (the human resolves it)`, 4);
  if (!o.allowLarge) {
    const b = brief(id);
    if (b.tokens > 2 * BRIEF_BUDGET) throw new MpError(`brief for ${id} is ≈${b.tokens} tokens (> 2× budget). Split the WP first (PROTOCOL 8.1); --allow-large overrides.`, 3);
  }
  const branchName = pr.branch && pr.branch !== '—' ? pr.branch : `wp/${id}-${o.slug || slugify(pr.title)}`;
  if (o.dryRun) return { message: `dry run: ${id} can be claimed by ${agent} on ${branchName}`, branch: branchName };
  updateStatusOnInt((st) => {
    const r = { ...st.byId[id] };
    if (r.status !== 'todo') throw new MpError(`${id} is ${r.status} (owner ${r.owner}); you lost the race or it was taken. Run mp next again.`, 4);
    if (!isReady(st, r)) throw new MpError(`${id} is not ready: dependencies not done`, 4);
    Object.assign(r, { status: 'in-progress', owner: agent, branch: branchName, updated: today() });
    return { rows: [r], message: `plan: claim ${id}`, trailers: { Agent: agent, Model: tier.model, Effort: tier.effort } };
  });
  const { int } = settings();
  if (gitOk(['fetch', '-q', 'origin', branchName])) git(['checkout', '-q', '-B', branchName, `origin/${branchName}`]);
  else git(['checkout', '-q', '-b', branchName, int]);
  return { message: `claimed ${id} as ${agent}; now on ${branchName}.`, branch: branchName, agent };
}

/** In-progress claims abandoned by a dead session: claimed at least 2 days ago and no push to the branch for 24 h. */
export function staleClaims(st, { now = process.env.MP_NOW ? Number(process.env.MP_NOW) : Date.now() } = {}) {
  const out = [];
  for (const r of st.rows.filter((x) => x.status === 'in-progress' && /^\d{4}-\d\d-\d\d$/.test(x.updated))) {
    if (now - Date.parse(`${r.updated}T00:00:00Z`) < 2 * 86400000) continue;
    let last = 0;
    if (r.branch && r.branch !== '—' && gitOk(['fetch', '-q', 'origin', r.branch])) last = Number(git(['log', '-1', '--format=%ct', `origin/${r.branch}`])) * 1000;
    if (now - last >= 86400000) out.push(r);
  }
  return out;
}

function takeOver(id, agent) {
  const { tier } = settings();
  let prev = null;
  updateStatusOnInt((st) => {
    const r = { ...st.byId[id] };
    if (r.status !== 'in-progress' || !staleClaims({ rows: [r] }).length) throw new MpError(`${id} is no longer a stale claim`, 4);
    prev = r.owner;
    Object.assign(r, { owner: agent, updated: today() });
    return { rows: [r], message: `plan: take over stale ${id} from ${prev}`, trailers: { Agent: agent, Model: tier.model, Effort: tier.effort } };
  });
  const r = parseStatus().byId[id];
  if (gitOk(['fetch', '-q', 'origin', r.branch])) git(['checkout', '-q', '-B', r.branch, `origin/${r.branch}`]);
  else git(['checkout', '-q', '-b', r.branch, settings().int]);
  return `took over stale ${id} from ${prev} (no push for 24 h); on ${r.branch}. Read your own work log and handoff notes in the brief first.`;
}

/**
 * `mp next [ID]`: sync, resume the WP this agent holds or claim the top-ranked pickable one, start the
 * toolchain setup in the background, and print the brief. One call replaces ready + claim + brief.
 */
export function next(idArg, o = {}) {
  const agent = agentId(o.agent);
  const { int } = settings();
  ensureClean();
  let setupMsg = '';
  try { setupMsg = setupBackground(); } catch (e) { setupMsg = `setup could not start: ${e.message}`; }
  const st = liveStatus();
  const held = st.rows.find((r) => r.owner === agent && ['in-progress', 'blocked'].includes(r.status));
  let id, head;
  if (held) {
    id = held.id;
    const cur = git(['rev-parse', '--abbrev-ref', 'HEAD']);
    if (cur !== held.branch) {
      if (gitOk(['fetch', '-q', 'origin', held.branch])) git(['checkout', '-q', '-B', held.branch, `origin/${held.branch}`]);
      else if (gitOk(['rev-parse', '--verify', '-q', held.branch])) git(['checkout', '-q', held.branch]);
      else throw new MpError(`you hold ${id} but its branch ${held.branch} exists neither locally nor on origin`);
    }
    head = `resuming ${id} (you hold it); on ${held.branch}.`;
  } else {
    syncInt(int); // notes on origin (e.g. stuck notes) must be visible locally before picking
    const cands = idArg ? [idArg] : rankedReady(st).map((x) => x.r).filter((r) => isPickable(st, r)).map((r) => r.id);
    if (!cands.length && (idArg || !staleClaims(parseStatus()).length)) {
      const prog = st.rows.filter((r) => ['in-progress', 'blocked', 'review'].includes(r.status)).map((r) => `${r.id} (${r.status} @${r.owner})`);
      const gates = rankedReady(st).filter((x) => isGate(x.r)).map((x) => x.r.id);
      const parked = st.rows.filter((r) => isReady(st, r) && !isGate(r) && stuckNotes(r.id).length).map((r) => `${r.id} (notes/${stuckNotes(r.id)[0]})`);
      throw new MpError([`NOTHING TO DO: no WP is ready. Stop and report this.`, `In progress elsewhere: ${prog.join(', ') || 'none'}`, `Waiting on the human: ${[...gates, ...parked].join(', ') || 'nothing'}`].join('\n'), 5);
    }
    let lastErr = null;
    if (!idArg) {
      for (const r of staleClaims(parseStatus())) {
        try { head = takeOver(r.id, agent); id = r.id; break; } catch (e) { if (e.code === 4) { lastErr = e; continue; } throw e; }
      }
    }
    for (const c of id ? [] : cands) {
      try { head = claim(c, { ...o, agent }).message; id = c; break; } catch (e) { if (e.code === 4 && !idArg) { lastErr = e; continue; } throw e; }
    }
    if (!id) throw lastErr || new MpError('could not claim any WP', 4);
  }
  const b = brief(id);
  return { message: `${head}\n${setupMsg}\n\n${b.text}`, id };
}

function currentWp() {
  const b = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  const m = b.match(/^wp\/([A-Za-z0-9]+-[A-Za-z0-9]+?[a-z]?)-/) || b.match(/^wp\/((?:P\d-\d\d[a-z]?|FIX-\d+|ADD-\d+))(?:-|$)/);
  return m ? m[1] : null;
}

export function ownsCheck(id = currentWp(), { quiet = false } = {}) {
  if (!id) throw new MpError('not on a wp/<ID>-… branch; pass the WP id');
  const { int } = settings();
  const st = parseStatus();
  const r = st.byId[id];
  if (!r) throw new MpError(`unknown WP ${id}`);
  const entries = owns(wpText(st, id));
  const wpFile = path.relative(REPO, path.join(PLAN, r.file));
  const always = [
    'migration-plan/STATUS.md', wpFile, 'migration-plan/notes/**', 'migration-plan/decisions/ADR-*.md', 'migration-plan/work-packages/FIX-*.md', 'migration-plan/work-packages/ADD-*.md', `migration-plan/work-packages/${id}?-*.md`,
    'web/package.json', 'web/pnpm-lock.yaml', '.gitignore', 'web/.gitignore', 'web/src/components/ui/*',
  ].map((g) => ({ glob: g }));
  const changed = git(['diff', '--name-only', `origin/${int}...HEAD`]).split('\n').filter(Boolean);
  const bad = changed.filter((f) => ![...entries, ...always].some((e) => matches(f, e)));
  const msg = bad.length ? `ownership check FAILED for ${id}; files outside Owns:\n${bad.map((f) => `  ${f}`).join('\n')}` : `ownership check ok (${changed.length} files)`;
  if (bad.length) throw new MpError(msg);
  return { message: quiet ? '' : msg };
}

function stubMarkers(id) {
  const res = spawnSync('git', ['grep', '-l', `Not implemented (WP ${id})`, '--', 'web'], { cwd: REPO, encoding: 'utf8' });
  return res.stdout.split('\n').filter(Boolean);
}

/** Changed web/ files on this branch (vs origin/$INT), relative to web/, existing only. */
export function changedWebFiles(re = /\.(tsx?|mts|mjs|cjs|js|css|json|md)$/) {
  const { int } = settings();
  let base = `origin/${int}`;
  if (!gitOk(['rev-parse', '--verify', '-q', base])) base = int;
  const tracked = git(['diff', '--name-only', `${base}...HEAD`]).split('\n');
  const wt = porcelain();
  return [...new Set([...tracked, ...wt])].filter((f) => f.startsWith('web/') && re.test(f) && fs.existsSync(path.join(REPO, f))).map((f) => f.slice(4));
}

/** Typecheck, lint, tests (+ prettier on changed files). --related limits lint/tests to changed files. */
export function check({ related = false } = {}) {
  ensureSetup();
  const changedTs = changedWebFiles(/\.(tsx?|mts)$/);
  const changedFmt = changedWebFiles().filter((f) => !f.startsWith('src/generated/'));
  const steps = [];
  if (related) {
    steps.push(['pnpm', ['run', 'typecheck']]);
    if (changedTs.length) {
      steps.push(['pnpm', ['exec', 'eslint', '--max-warnings=0', ...changedTs]]);
      steps.push(['pnpm', ['exec', 'vitest', 'related', '--run', '--reporter=dot', '--passWithNoTests', ...changedTs]]);
    }
  } else steps.push(['pnpm', ['run', 'check']]);
  if (changedFmt.length) steps.push(['pnpm', ['exec', 'prettier', '--check', '--ignore-unknown', ...changedFmt]]);
  let all = '';
  for (const [cmd, args] of steps) {
    try {
      all += exec(cmd, args, { env: { CI: '1' }, name: 'check', setupFirst: false, tail: 0 }).output + '\n';
    } catch (e) {
      const hint = args.includes('prettier') ? '\nFix formatting with: mp fmt' : '';
      throw new MpError(`check FAILED at: ${cmd} ${args.slice(0, 4).join(' ')}${args.length > 4 ? ' …' : ''}\n${e.message.split('\n').slice(1).join('\n')}${hint}`, e.code || 1);
    }
  }
  const log = logFile('check');
  fs.writeFileSync(log, all);
  const tail = all.trim().split('\n').filter((l) => /Test Files|Tests |passed/.test(l)).slice(-3);
  return { message: `check passed${related ? ' (related)' : ''}${tail.length ? '\n' + tail.join('\n') : ''}\n(full log: ${path.relative(REPO, log)})` };
}

/** prettier --write on the changed web files. */
export function fmt() {
  const files = changedWebFiles().filter((f) => !f.startsWith('src/generated/'));
  if (!files.length) return { message: 'no changed web files' };
  exec('pnpm', ['exec', 'prettier', '--write', '--ignore-unknown', ...files], { name: 'fmt', tail: 0 });
  return { message: `formatted ${files.length} file(s)` };
}

// ---------- WP file editing helpers (handoff, log, tick) ----------
function wpFileOf(id) {
  const st = parseStatus();
  const r = st.byId[id];
  if (!r) throw new MpError(`unknown WP ${id}`);
  return path.join(PLAN, r.file);
}

function replaceSectionBody(text, title, body) {
  const s = section(text, title);
  if (!s) throw new MpError(`WP file has no "## ${title}" section`);
  const lines = text.split('\n');
  const end = s.start + s.lines.length;
  return [...lines.slice(0, s.start + 1), '', body.trim(), '', ...lines.slice(end)].join('\n').replace(/\n{3,}/g, '\n\n');
}

/** `mp handoff [ID] [--file F]`: replace the Handoff notes body with stdin (or a file). */
export function handoff(idArg, o = {}) {
  const id = idArg || currentWp();
  if (!id) throw new MpError('not on a wp/<ID>-… branch; pass the WP id');
  const body = o.file ? fs.readFileSync(path.resolve(o.file), 'utf8') : fs.readFileSync(0, 'utf8');
  if (!body.trim()) throw new MpError('empty handoff notes (pipe them on stdin: mp handoff <<\'EOF\' … EOF)');
  const f = wpFileOf(id);
  fs.writeFileSync(f, replaceSectionBody(readText(f), 'Handoff notes', body));
  const n = body.trim().split('\n').length;
  return { message: `handoff notes written (${n} lines)${n > 40 ? '; WARNING: over ~40 lines, dependants see only the first 60' : ''}` };
}

/** `mp log "<text>" [--id ID]`: append a dated work-log line with your agent id. */
export function log(text, o = {}) {
  const id = o.id || currentWp();
  if (!id) throw new MpError('not on a wp/<ID>-… branch; pass --id');
  if (!text) throw new MpError('usage: mp log "<what was done; next step>"');
  const f = wpFileOf(id);
  const t = readText(f);
  const s = section(t, 'Work log');
  if (!s) throw new MpError('WP file has no "## Work log" section');
  const lines = t.split('\n');
  let end = s.start + s.lines.length;
  while (end > s.start + 1 && !lines[end - 1].trim()) end--;
  lines.splice(end, 0, ...(lines[end - 1].startsWith('- ') ? [] : ['']), `- ${today()} · ${agentId(o.agent)} · ${text}`);
  fs.writeFileSync(f, lines.join('\n').replace(/\n{3,}/g, '\n\n'));
  return { message: 'work log line added' };
}

const ADR011_IGNORE = /(\.pot?\b|locale|Plural-Forms|Transifex|i18n-pending|contract scenario|golden|CORS|API key|api_key|batter(y|ies)|\bequipment\b|calendar|iCal|LDAP|label print|thermal|demo mode|userfield|user entit|user object|OpenAPI endpoint|API docs page|SQLite import|config\.php conversion)/i;

/** `mp tick [ID]`: tick every open box in Tasks and Acceptance criteria; ADR-011-dropped lines are annotated instead. */
export function tick(idArg) {
  const id = idArg || currentWp();
  if (!id) throw new MpError('not on a wp/<ID>-… branch; pass the WP id');
  const f = wpFileOf(id);
  const t = readText(f);
  const lines = t.split('\n');
  let ticked = 0, skipped = 0;
  for (const title of ['Tasks', 'Acceptance criteria']) {
    const s = section(t, title);
    if (!s) continue;
    for (let i = s.start; i < s.start + s.lines.length; i++) {
      const l = lines[i];
      if (!/^\s*- \[ \]/.test(l) || /(FIX|ADD)-\d+/.test(l)) continue;
      if (/ADR-011/.test(l)) { skipped++; continue; }
      if (ADR011_IGNORE.test(l)) { lines[i] = `${l} _(not applicable: ADR-011)_`; skipped++; continue; }
      lines[i] = l.replace('- [ ]', '- [x]'); ticked++;
    }
  }
  fs.writeFileSync(f, lines.join('\n'));
  return { message: `ticked ${ticked} box(es); ${skipped} left open as ADR-011 / FIX / ADD items` };
}

/** Commit pending plan-side changes of this WP (its WP file, notes, new WP/ADR files) on the WP branch. */
function commitPlanFiles(id) {
  const st = parseStatus();
  const wpRel = path.relative(REPO, path.join(PLAN, st.byId[id].file));
  const ok = (f) => f === wpRel || f.startsWith('migration-plan/notes/') || /^migration-plan\/(decisions\/ADR-|work-packages\/(FIX|ADD)-|work-packages\/[A-Z0-9-]+[a-z]-)/.test(f);
  const dirty = porcelain();
  const other = dirty.filter((f) => !ok(f) && !f.startsWith('.mp/'));
  if (other.length) throw new MpError(`commit your work first; uncommitted files outside the plan:\n${other.map((f) => '  ' + f).join('\n')}`);
  const plan = dirty.filter(ok);
  if (!plan.length) return false;
  git(['add', '--', ...plan]);
  git(['commit', '-q', '-m', `${id}: handoff notes and work log\n\nAgent: ${agentId()}`]);
  return true;
}

export function done(idArg, o = {}) {
  const id = idArg || currentWp();
  if (!id) throw new MpError('not on a wp/<ID>-… branch; pass the WP id');
  const { int, mode } = settings();
  const st0 = parseStatus();
  const r0 = st0.byId[id];
  if (!r0) throw new MpError(`unknown WP ${id}`);
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  if (!branch.startsWith(`wp/${id}`)) throw new MpError(`run mp done from the WP branch (wp/${id}-…), not ${branch}`);
  if (o.tick) tick(id);
  if (o.log) log(o.log, { id, agent: o.agent });
  if (fs.readdirSync(path.join(PLAN, 'notes')).some((f) => f.startsWith('ALL__'))) digest();
  commitPlanFiles(id);
  ensureClean();
  const t = fs.readFileSync(path.join(PLAN, r0.file), 'utf8');
  const ho = section(t, 'Handoff notes');
  if (!ho || !ho.lines.slice(1).some((l) => l.trim() && !/^_.*_$/.test(l.trim()))) throw new MpError(`write the Handoff notes first: mp handoff <<'EOF' … EOF (PROTOCOL 7.6)`);
  const wl = section(t, 'Work log');
  if (!wl || !wl.lines.slice(1).some((l) => l.startsWith('- '))) throw new MpError(`add a Work log line first: mp done --log "<summary>" (PROTOCOL 7.6)`);
  const unticked = (section(t, 'Tasks')?.body + '\n' + section(t, 'Acceptance criteria')?.body).split('\n').filter((l) => /^\s*- \[ \]/.test(l) && !/(FIX|ADD)-\d+|ADR-011/.test(l));
  if (unticked.length && !o.force) throw new MpError(`unticked boxes without a FIX/ADD/ADR-011 reference (PROTOCOL 7.1):\n${unticked.join('\n')}\n(mp done --tick ticks them; --force if they are covered by Scope changes)`);
  const markers = stubMarkers(id);
  if (markers.length) throw new MpError(`stub markers for ${id} remain:\n${markers.join('\n')}`);
  for (let attempt = 1; attempt <= 3; attempt++) {
    git(['fetch', '-q', 'origin', int]);
    if (!gitOk(['rebase', '-q', `origin/${int}`])) { git(['rebase', '--abort']); throw new MpError(`rebase onto origin/${int} has conflicts; resolve them (git rebase origin/${int}) and run mp done again`); }
    ownsCheck(id, { quiet: true });
    if (!o.noCheck) check();
    git(['push', '-q', '--force-with-lease', 'origin', `HEAD:${branch}`]);
    if (mode === 'pr') {
      updateStatusOnInt((st) => ({ rows: [{ ...st.byId[id], status: 'review', updated: today() }], message: `plan: ${id} review`, trailers: { Agent: st.byId[id].owner } }));
      git(['checkout', '-q', branch]);
      return { message: `${id} pushed; open a PR from ${branch} into ${int} titled "${id}: ${r0.title}". Row set to review.` };
    }
    syncInt(int);
    if (!gitOk(['merge', '-q', '--ff-only', branch])) { git(['checkout', '-q', branch]); continue; }
    const st = parseStatus();
    fs.writeFileSync(STATUS_FILE, withRows(st, [{ ...st.byId[id], status: 'done', updated: today() }]));
    git(['add', path.relative(REPO, STATUS_FILE)]);
    git(['commit', '-q', '-m', `plan: ${id} done\n\nAgent: ${st.byId[id].owner}`]);
    if (gitOk(['push', '-q', 'origin', int])) return { message: `${id} merged into ${int} and marked done.\nNext: if your context is under ~40 % full, run mp next; otherwise stop and report (CLAUDE.md).` };
    git(['reset', '-q', '--hard', `origin/${int}`]);
    git(['checkout', '-q', branch]);
  }
  throw new MpError(`could not merge ${id} after 3 attempts; try again`);
}

function aroundWpBranch(fn) {
  const prev = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  if (prev.startsWith('wp/')) { ensureClean(); git(['push', '-q', 'origin', `HEAD:${prev}`]); }
  try { return fn(); } finally { if (prev.startsWith('wp/')) git(['checkout', '-q', prev]); }
}

export function release(id, o = {}) {
  return aroundWpBranch(() => releaseInner(id, o));
}

function releaseInner(id, o) {
  if (o.escalate) throw new MpError('there is one agent tier now; use mp release <ID> --stuck --reason "…" if the WP cannot be finished');
  if (o.stuck && !o.reason) throw new MpError('--stuck needs --reason "<what failed, what you tried>"');
  let note = null;
  const res = updateStatusOnInt((st) => {
    const r = { ...st.byId[id] };
    if (!['in-progress', 'blocked'].includes(r.status)) throw new MpError(`${id} is ${r.status}, not in-progress`);
    Object.assign(r, { status: 'todo', owner: '—', updated: today() });
    if (o.stuck) {
      note = path.join(PLAN, 'notes', `HUMAN__${id}__stuck-${today()}.md`);
      fs.writeFileSync(note, `# ${id} is stuck\n\n- To: HUMAN\n- From: ${id} (${st.byId[id].owner})\n- Date: ${today()}\n- Status: open\n- Urgency: blocking\n\n## Context\n${o.reason}\n\n## Request / information\nThe WP was released; \`mp next\` skips it until this note is resolved (set \`Status: resolved\` and add a Resolution). The branch ${r.branch} keeps the work so far.\n\n## Resolution\n`);
    }
    return { rows: [r], message: `plan: ${o.stuck ? 'park' : 'release'} ${id}`, trailers: { Agent: st.byId[id].owner } };
  }, { extraFiles: () => (note ? [path.relative(REPO, note)] : []) });
  return { message: `${res.message.replace('plan: ', '')}: done. The WIP branch stays on origin for the next agent.${o.stuck ? ' mp next skips it until the human resolves the note.' : ''}` };
}

export function setStatus(id, status, o = {}) {
  return aroundWpBranch(() => setStatusInner(id, status, o));
}

function setStatusInner(id, status, o) {
  if (status === 'blocked' && !(o.note && fs.existsSync(path.resolve(REPO, o.note)))) throw new MpError('mp block needs --note <path to the note you wrote in migration-plan/notes/>');
  updateStatusOnInt((st) => {
    const r = { ...st.byId[id] };
    const allowed = { blocked: ['in-progress'], 'in-progress': ['blocked', 'in-progress'] }[status];
    if (!allowed.includes(r.status)) throw new MpError(`${id} is ${r.status}`);
    Object.assign(r, { status, updated: today() });
    return { rows: [r], message: `plan: ${status === 'blocked' ? 'block' : 'touch'} ${id}`, trailers: { Agent: r.owner } };
  }, { extraFiles: () => (o.note ? [o.note] : []) });
  return { message: `${id} is ${status}` };
}

export { currentWp, depsOf, isDone };

// ---------- autonomy helpers ----------
/** Owners (WP ids) whose Owns match a repo-relative file path. */
export function ownersOf(st, file) {
  const out = [];
  for (const r of st.rows) {
    let t;
    try { t = wpText(st, r.id); } catch { continue; }
    if (owns(t).some((e) => matches(file, e))) out.push(r);
  }
  return out;
}

/**
 * `mp adopt <path...> --reason "…"`: take over files whose owner WP is done/abandoned (or that nobody owns)
 * by adding them to the current WP's Owns, and log the decision for the human's later review (notes/).
 * Refuses files a live WP (todo/in-progress/blocked/review) owns: note that WP and design around it.
 */
export function adopt(paths, o = {}) {
  const id = o.id || currentWp();
  if (!id) throw new MpError('not on a wp/<ID>-… branch; pass --id');
  if (!paths.length || !o.reason) throw new MpError('usage: mp adopt <path...> --reason "<why this WP must change it>"');
  const st = liveStatus();
  const f = path.join(PLAN, st.byId[id].file);
  let t = readText(f);
  const mine = owns(t);
  const added = [], refused = [];
  for (const p0 of paths) {
    const cwdIn = !path.relative(REPO, process.cwd()).startsWith('..');
    const p = path.relative(REPO, path.resolve(cwdIn ? process.cwd() : REPO, p0)).split(path.sep).join('/');
    if (mine.some((e) => matches(p, e))) continue;
    if (/^(controllers|services|views|public|migrations|localization|helpers|middleware|plugins)\//.test(p) || p === 'routes.php' || p === 'grocy.openapi.json') { refused.push(`${p}: legacy app / public contract, never edited before P8-06`); continue; }
    const owners = ownersOf(st, p).filter((r) => r.id !== id);
    const live = owners.find((r) => !['done', 'abandoned', 'split'].includes(r.status));
    if (live) { refused.push(`${p}: owned by ${live.id} (${live.status}); write mp note ${live.id} … and design around it`); continue; }
    const from = owners.map((r) => r.id).join(', ') || 'nobody';
    const s = section(t, 'Owns');
    const lines = t.split('\n');
    let end = s.start + s.lines.length;
    while (end > s.start + 1 && !lines[end - 1].trim()) end--;
    lines.splice(end, 0, `- \`${p}\` (adopted from ${from}: ${o.reason})`);
    t = lines.join('\n');
    added.push(`${p} (from ${from})`);
  }
  fs.writeFileSync(f, t);
  if (added.length) {
    const slug = `adopted-${path.basename(added[0].split(' ')[0]).replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase()}`;
    decide(slug, { from: id, title: `${id} adopted ${added.length} file(s)`, text: `Adopted: ${added.join('; ')}.\nReason: ${o.reason}`, quiet: true });
  }
  if (refused.length && !added.length) throw new MpError(`nothing adopted:\n${refused.map((x) => '  ' + x).join('\n')}`, 7);
  return { message: [added.length ? `adopted into ${id}'s Owns: ${added.join(', ')}` : '', refused.length ? `refused:\n${refused.map((x) => '  ' + x).join('\n')}` : ''].filter(Boolean).join('\n') };
}

/**
 * `mp decide <slug> --from <ID> --title "…" [--text "…"]` (or the decision on stdin): record a decision the
 * agent took instead of waiting for the human. Non-blocking: Status `decided`; `mp review` lists them.
 */
export function decide(slug, o = {}) {
  const from = o.from || currentWp();
  if (!slug || !from) throw new MpError('usage: mp decide <slug> [--from <ID>] --title "…" [--text "…" | stdin]');
  let text = o.text;
  if (!text) { try { text = fs.readFileSync(0, 'utf8'); } catch { text = ''; } }
  if (!text || !text.trim()) throw new MpError('the decision text is empty (pass --text or pipe it on stdin)');
  const dir = path.join(PLAN, 'notes');
  let file = path.join(dir, `HUMAN__${from}__${slug}.md`);
  for (let i = 2; fs.existsSync(file); i++) file = path.join(dir, `HUMAN__${from}__${slug}-${i}.md`);
  fs.writeFileSync(file, `# ${o.title || slug.replace(/-/g, ' ')}\n\n- To: HUMAN\n- From: ${from} (${agentId()})\n- Date: ${today()}\n- Status: decided\n- Urgency: review\n\n## Decision\n${text.trim()}\n\n## Review\n_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._\n`);
  return { message: o.quiet ? '' : `decision recorded: ${path.relative(REPO, file)} (commit it with your work; mp done does)` };
}

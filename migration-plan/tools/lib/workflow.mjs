// Git workflow commands: claim, done, release, block, resume, touch, owns-check, check.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { REPO, PLAN, STATUS_FILE, MODELS, EFFORTS, settings, parseStatus, withRows, depsOf, isDone, isReady, isGate, modelFamily, today, wpText, owns, matches, section } from './plan.mjs';
import { brief, BRIEF_BUDGET } from './brief.mjs';

export class MpError extends Error { constructor(msg, code = 1) { super(msg); this.code = code; } }

const git = (args, opts = {}) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();
const gitOk = (args) => spawnSync('git', args, { cwd: REPO, encoding: 'utf8' }).status === 0;
const MPDIR = path.join(REPO, '.mp');
const mpFile = (n) => path.join(MPDIR, n);

export function agentId(given) {
  if (given) return given;
  fs.mkdirSync(MPDIR, { recursive: true });
  const f = mpFile('agent-id');
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8').trim();
  const id = `agent-${crypto.randomBytes(2).toString('hex')}`;
  fs.writeFileSync(f, id + '\n');
  return id;
}

const sessionModel = () => (fs.existsSync(mpFile('session-model')) ? modelFamily(fs.readFileSync(mpFile('session-model'), 'utf8')) : null);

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

export function claim(id, o) {
  const model = modelFamily(o.model);
  const effort = o.effort;
  if (!model) throw new MpError('--model is required (your session model, e.g. --model sonnet or --model claude-sonnet-5-5)');
  if (!EFFORTS.includes(effort)) throw new MpError(`--effort is required: one of ${EFFORTS.join(', ')} (your session effort)`);
  const sm = sessionModel();
  if (sm && sm !== model) throw new MpError(`this session runs ${sm} (recorded by the SessionStart hook), not ${model}`);
  const agent = agentId(o.agent);
  const pre = parseStatus();
  const pr = pre.byId[id];
  if (!pr) throw new MpError(`unknown WP ${id}`);
  if (isGate(pr)) throw new MpError(`${id} is a human gate; agents never claim it`);
  if (pr.model !== model || pr.effort !== effort) {
    throw new MpError(`${id} is sized for ${pr.model}/${pr.effort}; this session is ${model}/${effort}. Refusing (PROTOCOL 4a).\nFind WPs sized for you: mp ready --model ${model} --effort ${effort}`, 3);
  }
  const held = pre.rows.find((r) => r.owner === agent && ['in-progress', 'blocked'].includes(r.status));
  if (held) throw new MpError(`${agent} already holds ${held.id} (${held.status}); finish or release it first`);
  if (!o.allowLarge) {
    const b = brief(id);
    if (b.tokens > 2 * BRIEF_BUDGET) throw new MpError(`brief for ${id} is ≈${b.tokens} tokens (> 2× budget). Split the WP first (PROTOCOL 8.1) or ask the human; --allow-large overrides.`, 3);
  }
  const branchName = pr.branch && pr.branch !== '—' ? pr.branch : `wp/${id}-${o.slug || slugify(pr.title)}`;
  if (o.dryRun) return { message: `dry run: ${id} can be claimed by ${agent} (${model}/${effort}) on ${branchName}` };
  updateStatusOnInt((st) => {
    const r = { ...st.byId[id] };
    if (r.status !== 'todo') throw new MpError(`${id} is ${r.status} (owner ${r.owner}); you lost the race or it was taken. Run mp ready again.`, 4);
    if (!isReady(st, r)) throw new MpError(`${id} is not ready: dependencies not done`, 4);
    Object.assign(r, { status: 'in-progress', owner: agent, branch: branchName, updated: today() });
    return { rows: [r], message: `plan: claim ${id}`, trailers: { Agent: agent, Model: model, Effort: effort } };
  });
  const { int } = settings();
  if (gitOk(['fetch', '-q', 'origin', branchName])) git(['checkout', '-q', '-B', branchName, `origin/${branchName}`]);
  else git(['checkout', '-q', '-b', branchName, int]);
  return { message: `claimed ${id} as ${agent} (${model}/${effort}); now on ${branchName}.\nNext: mp brief ${id}` };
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

export function check({ related = false } = {}) {
  const { int } = settings();
  const web = path.join(REPO, 'web');
  const steps = [];
  if (related) {
    const changed = git(['diff', '--name-only', `origin/${int}...HEAD`]).split('\n').filter((f) => f.startsWith('web/') && /\.(tsx?|mts)$/.test(f) && fs.existsSync(path.join(REPO, f))).map((f) => f.slice(4));
    steps.push(['pnpm', ['run', 'typecheck']]);
    if (changed.length) {
      steps.push(['pnpm', ['exec', 'eslint', '--max-warnings=0', ...changed]]);
      steps.push(['pnpm', ['exec', 'vitest', 'related', '--run', '--reporter=dot', ...changed]]);
    }
  } else steps.push(['pnpm', ['run', 'check']]);
  fs.mkdirSync(path.join(MPDIR, 'logs'), { recursive: true });
  const log = path.join(MPDIR, 'logs', `check-${Date.now()}.log`);
  let all = '';
  for (const [cmd, args] of steps) {
    const res = spawnSync(cmd, args, { cwd: web, encoding: 'utf8', env: { ...process.env, CI: '1', FORCE_COLOR: '0', NO_COLOR: '1' }, maxBuffer: 64 * 1024 * 1024 });
    const outp = `$ ${cmd} ${args.join(' ')}\n${res.stdout || ''}${res.stderr || ''}`;
    all += outp + '\n';
    if (res.status !== 0) {
      fs.writeFileSync(log, all);
      const lines = outp.split('\n');
      const keep = new Set();
      lines.forEach((l, i) => { if (/(error|Error|FAIL|✗|×|failed|Expected|Received|AssertionError|warning)/.test(l)) for (let k = Math.max(0, i - 1); k <= Math.min(lines.length - 1, i + 2); k++) keep.add(k); });
      const picked = [...keep].sort((a, b) => a - b).map((i) => lines[i]).slice(0, 80);
      throw new MpError(`check FAILED at: ${cmd} ${args.join(' ')}\n${picked.join('\n')}\n(full log: ${path.relative(REPO, log)})`, res.status || 1);
    }
  }
  fs.writeFileSync(log, all);
  const tail = all.trim().split('\n').filter((l) => /Test Files|Tests |passed|✓/.test(l)).slice(-3);
  return { message: `check passed${related ? ' (related)' : ''}${tail.length ? '\n' + tail.join('\n') : ''}\n(full log: ${path.relative(REPO, log)})` };
}

export function done(idArg, o = {}) {
  const id = idArg || currentWp();
  if (!id) throw new MpError('not on a wp/<ID>-… branch; pass the WP id');
  const { int, mode } = settings();
  ensureClean();
  const st0 = parseStatus();
  const r0 = st0.byId[id];
  if (!r0) throw new MpError(`unknown WP ${id}`);
  const branch = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  if (!branch.startsWith(`wp/${id}`)) throw new MpError(`run mp done from the WP branch (wp/${id}-…), not ${branch}`);
  const t = fs.readFileSync(path.join(PLAN, r0.file), 'utf8');
  const ho = section(t, 'Handoff notes');
  if (!ho || !ho.lines.slice(1).some((l) => l.trim() && !/^_.*_$/.test(l.trim()))) throw new MpError(`write the Handoff notes in your WP file first (PROTOCOL 7.6)`);
  const wl = section(t, 'Work log');
  if (!wl || !wl.lines.slice(1).some((l) => l.startsWith('- '))) throw new MpError(`add a Work log line in your WP file first (PROTOCOL 7.6)`);
  const unticked = (section(t, 'Tasks')?.body + '\n' + section(t, 'Acceptance criteria')?.body).split('\n').filter((l) => /^\s*- \[ \]/.test(l) && !/(FIX|ADD)-\d+|ADR-011/.test(l));
  if (unticked.length && !o.force) throw new MpError(`unticked boxes without a FIX/ADD/ADR-011 reference (PROTOCOL 7.1):\n${unticked.join('\n')}\n(--force if they are covered by Scope changes)`);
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
    if (gitOk(['push', '-q', 'origin', int])) return { message: `${id} merged into ${int} and marked done.` };
    git(['reset', '-q', '--hard', `origin/${int}`]);
    git(['checkout', '-q', branch]);
  }
  throw new MpError(`could not merge ${id} after 3 attempts; try again`);
}

const nextTier = (model, effort) => {
  const i = MODELS.indexOf(model);
  if (i >= 0 && i < MODELS.length - 1) return [MODELS[i + 1], effort];
  const e = EFFORTS.indexOf(effort);
  if (model === 'opus' && e >= 0 && e < EFFORTS.length - 1) return [model, EFFORTS[e + 1]];
  return null;
};

function aroundWpBranch(fn) {
  const prev = git(['rev-parse', '--abbrev-ref', 'HEAD']);
  if (prev.startsWith('wp/')) { ensureClean(); git(['push', '-q', 'origin', `HEAD:${prev}`]); }
  try { return fn(); } finally { if (prev.startsWith('wp/')) git(['checkout', '-q', prev]); }
}

export function release(id, o = {}) {
  return aroundWpBranch(() => releaseInner(id, o));
}

function releaseInner(id, o) {
  if (o.escalate && !o.reason) throw new MpError('--escalate needs --reason "<what failed>"');
  let note = null;
  const res = updateStatusOnInt((st) => {
    const r = { ...st.byId[id] };
    if (!['in-progress', 'blocked'].includes(r.status)) throw new MpError(`${id} is ${r.status}, not in-progress`);
    const from = `${r.model}/${r.effort}`;
    Object.assign(r, { status: 'todo', owner: '—', updated: today() });
    let msg = `plan: release ${id}`;
    if (o.escalate) {
      const nt = nextTier(r.model, r.effort);
      if (!nt) throw new MpError(`${id} is already at ${from}; write a note to HUMAN instead`);
      [r.model, r.effort] = nt;
      msg = `plan: release and escalate ${id} (${from} -> ${r.model}/${r.effort})`;
      note = path.join(PLAN, 'notes', `HUMAN__${id}__escalated-${today()}.md`);
      fs.writeFileSync(note, `# ${id} escalated from ${from} to ${r.model}/${r.effort}\n\n- To: HUMAN\n- From: ${id} (${st.byId[id].owner})\n- Date: ${today()}\n- Status: open\n- Urgency: fyi\n\n## Context\n${o.reason}\n\n## Request / information\nThe WP was released and its STATUS row now asks for ${r.model}/${r.effort}. The branch ${r.branch} keeps the work so far. Check the WP file header (Model/Effort) matches, or adjust it.\n`);
    }
    return { rows: [r], message: msg, trailers: { Agent: st.byId[id].owner } };
  }, { extraFiles: () => (note ? [path.relative(REPO, note)] : []) });
  return { message: `${res.message.replace('plan: ', '')}: done. The WIP branch stays on origin for the next agent.` };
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

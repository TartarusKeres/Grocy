// Tests for mp. Run: node --test migration-plan/tools/test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const MP = path.resolve(here, '../mp');
const GIT_ENV = { GIT_AUTHOR_NAME: 'mp-test', GIT_AUTHOR_EMAIL: 'mp@test', GIT_COMMITTER_NAME: 'mp-test', GIT_COMMITTER_EMAIL: 'mp@test' };

const mp = (args, env = {}, input) => {
  const r = spawnSync('node', [MP, ...args], { encoding: 'utf8', input, env: { ...process.env, ...GIT_ENV, MP_SETUP: 'off', ...env } });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

// ---------- against the real plan ----------
test('lint passes on the real plan', () => {
  const r = mp(['lint']);
  assert.equal(r.code, 0, r.out + r.err);
});

test('sql extracts views and triggers', () => {
  assert.match(mp(['sql', 'stock_current']).out, /^CREATE VIEW stock_current/);
  const t = mp(['sql', '--on', 'products']).out;
  assert.match(t, /CREATE TRIGGER/);
  assert.match(t, /END;/);
  assert.match(mp(['sql', 'no_such_thing']).out, /not found/);
});

test('php extracts one method, brace-matched', () => {
  const r = mp(['php', 'StockService::ConsumeProduct']).out;
  assert.match(r, /^\/\/ services\/StockService\.php:\d+-\d+/);
  assert.match(r, /function ConsumeProduct\(/);
  assert.doesNotMatch(r, /function \w+\([\s\S]*function \w+\(/, 'only one function');
  assert.match(r.trimEnd(), /}$/);
});

test('section and ref extract only what is asked', () => {
  assert.match(mp(['section', 'PROTOCOL.md', '7']).out, /^## 7\. Definition of Done/);
  const ref = mp(['ref', 'api', 'consume']).out.split('\n').filter(Boolean);
  assert.ok(ref.length > 1 && ref.every((l) => l.startsWith('|')));
  assert.match(mp(['ref', 'api', 'batteries']).out, /dropped: ADR-011/);
});

test('briefs of live WPs stay under budget', () => {
  for (const id of ['P2-03', 'P2-05', 'P5-08', 'P1-12']) {
    const r = mp(['brief', id]);
    assert.equal(r.code, 0, r.err);
    const tok = Number(r.out.match(/Brief ≈ (\d+) tokens/)[1]);
    assert.ok(tok < 12000, `${id} brief is ${tok} tokens`);
  }
});

test('ready WPs on the local board are all sized for the single agent tier', async () => {
  const { parseStatus, rankedReady, isGate } = await import('../lib/plan.mjs');
  const ready = rankedReady(parseStatus()).filter((x) => !isGate(x.r));
  assert.ok(ready.length > 0);
  for (const { r } of ready) assert.equal(`${r.model}/${r.effort}`, 'opus/xhigh', r.id);
  assert.equal(mp(['ready']).code, 0);
});

test('fixture, sqlite and page answer legacy questions compactly', () => {
  const f = mp(['fixture', 'edge', 'stock_current', 'product_id=1']).out;
  assert.match(f, /1\/\d+ rows/);
  assert.match(f, /"amount_aggregated":3750\.0/, 'floats keep their .0');
  assert.match(mp(['fixture', 'edge', 'meal_plan_sections']).out, /'' in: name/);
  const p = mp(['page', '/consume']).out;
  assert.match(p, /UI capture: oracle\/ui-capture\/base\/consume\.md/);
  assert.match(p, /#location_id <select>/);
  assert.match(p, /API calls: .*stock\/products/);
  if (spawnSync('php', ['-m'], { encoding: 'utf8' }).stdout?.includes('pdo_sqlite')) {
    assert.match(mp(['sqlite', 'edge', 'SELECT count(*) AS n FROM products']).out, /\{"n":20\}/);
  }
});

test('read guard blocks whole reads of big legacy files and fixture JSON, not heredoc data', () => {
  const guard = path.resolve(here, '../hooks/guard-read.mjs');
  const run = (input) => spawnSync('node', [guard], { input: JSON.stringify(input), encoding: 'utf8', cwd: path.resolve(here, '../../..') });
  assert.equal(run({ tool_name: 'Read', tool_input: { file_path: 'views/productform.blade.php' } }).status, 2);
  assert.equal(run({ tool_name: 'Read', tool_input: { file_path: 'views/productform.blade.php', limit: 50 } }).status, 0);
  assert.equal(run({ tool_name: 'Read', tool_input: { file_path: 'views/login.blade.php' } }).status, 0);
  const fx = 'oracle/fixtures/edge/dump/products.json';
  assert.equal(run({ tool_name: 'Bash', tool_input: { command: `cat ${fx}` } }).status, 2);
  assert.equal(run({ tool_name: 'Bash', tool_input: { command: `python3 - <<'EOF'\nprint("cat ${fx}")\nEOF` } }).status, 0);
});

test('glob matching', async () => {
  const { globToRe, matches } = await import('../lib/plan.mjs');
  assert.ok(globToRe('web/src/a/**').test('web/src/a/b/c.ts'));
  assert.ok(!globToRe('web/src/a/*').test('web/src/a/b/c.ts'));
  assert.ok(globToRe('web/app/(app)/x/[id]/page.tsx').test('web/app/(app)/x/[id]/page.tsx'));
  assert.ok(!matches('web/src/server/auth/providers/ldap/x.ts', { glob: 'web/src/server/auth/**', exclude: 'web/src/server/auth/providers/ldap/**' }));
});

// ---------- git workflow on a throwaway repo ----------
function wpFile(id, model, effort, owns) {
  return `# ${id} · Test ${id}

| | |
|---|---|
| Phase | test |
| Size | S |
| Model | ${model} |
| Effort | ${effort} |
| Release | base |
| Depends on | — |
| Unblocks | — |

## Goal

Test.

## Owns (exclusive write scope)

- \`${owns}\`

## Tasks

- [ ] Do it.

## Acceptance criteria

- [x] Global Definition of Done (PROTOCOL section 7)

## Handoff notes

_Filled in by the owner when the WP is done._

## Work log

_Append-only._
`;
}

function setupRepo() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-test-'));
  const origin = path.join(tmp, 'origin.git');
  const seed = path.join(tmp, 'seed');
  const g = (cwd, ...a) => execFileSync('git', a, { cwd, env: { ...process.env, ...GIT_ENV }, encoding: 'utf8' });
  g(tmp, 'init', '-q', '--bare', '-b', 'nextjs-migration', origin);
  fs.mkdirSync(path.join(seed, 'migration-plan/work-packages'), { recursive: true });
  for (const d of ['notes', 'architecture', 'reference', 'phases']) fs.mkdirSync(path.join(seed, 'migration-plan', d), { recursive: true });
  fs.writeFileSync(path.join(seed, 'migration-plan/README.md'), '| Setting | Value |\n|---|---|\n| Integration branch | `nextjs-migration` | x |\n| Merge mode | `direct` | x |\n| Agent tier | `opus/xhigh` | x |\n');
  fs.writeFileSync(path.join(seed, 'migration-plan/architecture/conventions.md'), '# C\n\n## General\n\nBe nice.\n\n## Testing\n\nTest.\n');
  fs.writeFileSync(path.join(seed, 'migration-plan/reference/legacy-schema.sql'), 'CREATE TABLE t (id INTEGER);\n');
  const rows = [['P9-01', 'opus', 'xhigh', '—', 'src/p901/**'], ['P9-02', 'opus', 'xhigh', '—', 'src/p902/**'], ['P9-03', 'opus', 'xhigh', 'P9-01', 'src/p903/**']];
  let st = '# Status\n\n## Phase 9 – Test\n\n| WP | Title | Size | Model | Effort | Release | Depends on | Status | Owner | Branch | Updated |\n|---|---|---|---|---|---|---|---|---|---|---|\n';
  for (const [id, m, e, d, o] of rows) {
    fs.writeFileSync(path.join(seed, `migration-plan/work-packages/${id}-test.md`), wpFile(id, m, e, o));
    st += `| [${id}](work-packages/${id}-test.md) | Test ${id} | S | ${m} | ${e} | base | ${d} | todo | — | — | — |\n`;
  }
  fs.writeFileSync(path.join(seed, 'migration-plan/STATUS.md'), st);
  fs.writeFileSync(path.join(seed, '.gitignore'), '.mp/\n');
  fs.writeFileSync(path.join(seed, 'migration-plan/notes/README.md'), '# notes\n');
  g(tmp, 'init', '-q', '-b', 'nextjs-migration', seed);
  g(seed, 'add', '-A');
  g(seed, 'commit', '-q', '-m', 'seed');
  g(seed, 'remote', 'add', 'origin', origin);
  g(seed, 'push', '-q', 'origin', 'nextjs-migration');
  const clone = (name) => { const p = path.join(tmp, name); g(tmp, 'clone', '-q', '-b', 'nextjs-migration', origin, p); return p; };
  return { tmp, a: clone('a'), b: clone('b'), g };
}

test('next claims the top WP, races resolve, handoff + done --tick --log merge, stuck WPs are parked, adopt and decide log', () => {
  const { a, b, g, tmp } = setupRepo();
  try {
    const A = (args, input) => mp([...args, '--agent', 'agent-aaaa'], { MP_ROOT: a }, input);
    const B = (args, input) => mp([...args, '--agent', 'agent-bbbb'], { MP_ROOT: b }, input);

    let r = A(['next', 'P9-03']);
    assert.equal(r.code, 4, 'not ready refused: ' + r.err);

    r = A(['next']);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /claimed P9-01 as agent-aaaa/, 'top-ranked WP (unblocks P9-03) first');
    assert.match(r.out, /# Brief P9-01/);
    assert.match(g(a, 'rev-parse', '--abbrev-ref', 'HEAD'), /^wp\/P9-01-/);
    assert.match(g(a, 'log', '-1', '--format=%B', 'origin/nextjs-migration'), /Model: opus\nEffort: xhigh/);

    r = A(['next']);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /resuming P9-01/, 'an agent holding a WP resumes it');

    r = B(['claim', 'P9-01']);
    assert.equal(r.code, 4, 'second claim loses');
    r = B(['next']);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /claimed P9-02 as agent-bbbb/, 'the other agent gets the next WP');

    // done needs handoff notes, ticks boxes, writes the log line, refuses files outside Owns
    fs.mkdirSync(path.join(a, 'src/p901'), { recursive: true });
    fs.writeFileSync(path.join(a, 'src/p901/x.txt'), 'x');
    fs.writeFileSync(path.join(a, 'outside.txt'), 'x');
    g(a, 'add', '-A'); g(a, 'commit', '-q', '-m', 'P9-01: work');
    r = A(['done', '--no-check']);
    assert.notEqual(r.code, 0);
    assert.match(r.err, /Handoff notes/);
    r = A(['handoff'], 'Built x in src/p901.\nNo deviations.\n');
    assert.equal(r.code, 0, r.err);
    r = A(['done', '--no-check', '--tick', '--log', 'built x; next: none']);
    assert.notEqual(r.code, 0);
    assert.match(r.err, /outside\.txt/);
    g(a, 'rm', '-q', 'outside.txt'); g(a, 'commit', '-q', '-m', 'P9-01: fix');
    r = A(['done', '--no-check']);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /merged into nextjs-migration/);
    g(b, 'fetch', '-q', 'origin');
    const st = g(b, 'show', 'origin/nextjs-migration:migration-plan/STATUS.md');
    assert.match(st, /\| \[P9-01\].*\| done \| agent-aaaa \|/);
    assert.equal(g(b, 'show', 'origin/nextjs-migration:src/p901/x.txt'), 'x');
    const wpDone = g(b, 'show', 'origin/nextjs-migration:migration-plan/work-packages/P9-01-test.md');
    assert.match(wpDone, /Built x in src\/p901\./);
    assert.match(wpDone, /- \[x\] Do it\./);
    assert.match(wpDone, /- \d{4}-\d\d-\d\d · agent-aaaa · built x; next: none/);

    // adopt a done WP's file into P9-02; refuse a live WP's file; decide logs without blocking
    r = B(['adopt', 'src/p901/x.txt', '--reason', 'needs a second line']);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /adopted into P9-02's Owns: src\/p901\/x\.txt \(from P9-01\)/);
    r = B(['adopt', 'src/p903/y.txt', '--reason', 'want it']);
    assert.equal(r.code, 7);
    assert.match(r.err, /owned by P9-03 \(todo\)/);
    r = B(['decide', 'keep-legacy-rounding', '--title', 'Keep legacy rounding'], 'Rounded like legacy (oracle).');
    assert.equal(r.code, 0, r.err);
    const rv = mp(['review'], { MP_ROOT: b }).out;
    assert.match(rv, /Decisions agents took .*: 2/);
    assert.match(rv, /Keep legacy rounding/);

    // stuck: P9-02 is parked and skipped by next
    g(b, 'add', '-A'); g(b, 'commit', '-q', '-m', 'P9-02: wip');
    r = B(['release', 'P9-02', '--stuck', '--reason', 'parity kept failing']);
    assert.equal(r.code, 0, r.err);
    g(a, 'fetch', '-q', 'origin');
    assert.match(g(a, 'ls-tree', '--name-only', '-r', 'origin/nextjs-migration', 'migration-plan/notes'), /HUMAN__P9-02__stuck/);
    r = A(['next']);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /claimed P9-03/, 'P9-03 is ready now; P9-02 is parked');
    r = A(['release', 'P9-03']);
    assert.equal(r.code, 0, r.err);
    r = B(['next']);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /claimed P9-03/);
    r = A(['next']);
    assert.equal(r.code, 5, 'nothing left: ' + r.out + r.err);
    assert.match(r.err, /NOTHING TO DO/);
    assert.match(r.err, /P9-02 \(notes\/HUMAN__P9-02__stuck/);

    // a dead session's claim (old claim date, no push for 24 h) is taken over by the next agent
    const later = String(Date.now() + 3 * 86400000);
    const C = (args) => mp([...args, '--agent', 'agent-cccc'], { MP_ROOT: a, MP_NOW: later });
    g(b, 'fetch', '-q', 'origin');
    r = C(['next']);
    assert.equal(r.code, 0, r.err);
    assert.match(r.out, /took over stale P9-03 from agent-bbbb/);
    g(b, 'fetch', '-q', 'origin');
    assert.match(g(b, 'show', 'origin/nextjs-migration:migration-plan/STATUS.md'), /\| \[P9-03\].*\| in-progress \| agent-cccc \|/);

    r = mp(['lint', '--commits', 'origin/nextjs-migration'], { MP_ROOT: a });
    assert.doesNotMatch(r.out, /missing Model/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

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

const mp = (args, env = {}) => {
  const r = spawnSync('node', [MP, ...args], { encoding: 'utf8', env: { ...process.env, ...GIT_ENV, ...env } });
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

test('ready lists only WPs sized for the given model', () => {
  const r = mp(['ready', '--model', 'claude-haiku-5-5']).out;
  for (const l of r.split('\n').filter((x) => /^P\d/.test(x))) assert.match(l, /haiku\//);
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

- [x] Do it.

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
  fs.writeFileSync(path.join(seed, 'migration-plan/README.md'), '| Setting | Value |\n|---|---|\n| Integration branch | `nextjs-migration` | x |\n| Merge mode | `direct` | x |\n');
  fs.writeFileSync(path.join(seed, 'migration-plan/architecture/conventions.md'), '# C\n\n## General\n\nBe nice.\n\n## Testing\n\nTest.\n');
  fs.writeFileSync(path.join(seed, 'migration-plan/reference/legacy-schema.sql'), 'CREATE TABLE t (id INTEGER);\n');
  const rows = [['P9-01', 'sonnet', 'medium', '—', 'src/p901/**'], ['P9-02', 'haiku', 'medium', '—', 'src/p902/**'], ['P9-03', 'sonnet', 'medium', 'P9-01', 'src/p903/**']];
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

test('claim enforces sizing, wins races once, done merges, release escalates', () => {
  const { a, b, g, tmp } = setupRepo();
  try {
    const A = (args) => mp([...args], { MP_ROOT: a });
    const B = (args) => mp([...args], { MP_ROOT: b });

    let r = A(['claim', 'P9-01', '--model', 'opus', '--effort', 'high', '--agent', 'agent-aaaa']);
    assert.equal(r.code, 3, 'wrong tier refused');
    assert.match(r.err, /sized for sonnet\/medium/);

    r = A(['claim', 'P9-03', '--model', 'sonnet', '--effort', 'medium', '--agent', 'agent-aaaa']);
    assert.equal(r.code, 4, 'not ready refused: ' + r.err);

    r = A(['claim', 'P9-01', '--model', 'claude-sonnet-5-5', '--effort', 'medium', '--agent', 'agent-aaaa']);
    assert.equal(r.code, 0, r.err);
    assert.match(g(a, 'rev-parse', '--abbrev-ref', 'HEAD'), /^wp\/P9-01-/);
    assert.match(g(a, 'log', '-1', '--format=%B', 'origin/nextjs-migration'), /Model: sonnet\nEffort: medium/);

    r = B(['claim', 'P9-01', '--model', 'sonnet', '--effort', 'medium', '--agent', 'agent-bbbb']);
    assert.equal(r.code, 4, 'second claim loses');
    assert.match(r.err, /in-progress/);

    // ownership violation blocks done
    fs.mkdirSync(path.join(a, 'src/p901'), { recursive: true });
    fs.writeFileSync(path.join(a, 'src/p901/x.txt'), 'x');
    fs.writeFileSync(path.join(a, 'outside.txt'), 'x');
    const wp = path.join(a, 'migration-plan/work-packages/P9-01-test.md');
    fs.writeFileSync(wp, fs.readFileSync(wp, 'utf8').replace('_Filled in by the owner when the WP is done._', 'Built x.').replace('_Append-only._', '_Append-only._\n\n- 2026-12-12 · agent-aaaa · done'));
    g(a, 'add', '-A'); g(a, 'commit', '-q', '-m', 'P9-01: work');
    r = A(['done', '--no-check']);
    assert.notEqual(r.code, 0);
    assert.match(r.err, /outside\.txt/);
    g(a, 'rm', '-q', 'outside.txt'); g(a, 'commit', '-q', '-m', 'P9-01: fix');

    r = A(['done', '--no-check']);
    assert.equal(r.code, 0, r.err);
    g(b, 'fetch', '-q', 'origin');
    const st = g(b, 'show', 'origin/nextjs-migration:migration-plan/STATUS.md');
    assert.match(st, /\| \[P9-01\].*\| done \| agent-aaaa \|/);
    assert.ok(g(b, 'show', 'origin/nextjs-migration:src/p901/x.txt') === 'x');

    // P9-03 is now ready for B; escalation path on P9-02
    r = B(['claim', 'P9-02', '--model', 'haiku', '--effort', 'medium', '--agent', 'agent-bbbb']);
    assert.equal(r.code, 0, r.err);
    r = B(['release', 'P9-02', '--escalate', '--reason', 'parity tests kept failing']);
    assert.equal(r.code, 0, r.err);
    g(a, 'fetch', '-q', 'origin');
    const st2 = g(a, 'show', 'origin/nextjs-migration:migration-plan/STATUS.md');
    assert.match(st2, /\| \[P9-02\].*\| sonnet \| medium \|.*\| todo \| — \|/);
    assert.match(g(a, 'ls-tree', '--name-only', '-r', 'origin/nextjs-migration', 'migration-plan/notes'), /HUMAN__P9-02__escalated/);

    // lint flags a claim commit that bypassed mp
    r = mp(['lint', '--commits', 'origin/nextjs-migration'], { MP_ROOT: a });
    assert.doesNotMatch(r.out, /claim P9-0\d: missing Model/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

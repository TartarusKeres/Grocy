// Command-line entry for `mp`.
import { parseStatus, rankedReady, isReady, isGate, depsOf, isDone, modelFamily, releaseIdx, MODEL_IDS, metrics, settings, stuckNotes } from './plan.mjs';
import { sql, php, ref, sectionCmd, nextdoc } from './extract.mjs';
import { brief } from './brief.mjs';
import { generate } from './generate.mjs';
import { lint, digest, note } from './lint.mjs';
import { liveStatus, claim, next, done, release, setStatus, ownsCheck, check, fmt, handoff, log, tick, adopt, decide, MpError } from './workflow.mjs';
import { setup, setupBackground, ensureSetup, setupStatus, exec } from './env.mjs';
import { fixture, sqlite, oracle, page } from './legacy.mjs';
import { review } from './lint.mjs';

const HELP = `mp — migration-plan helper (zero dependencies). Run from the repo root:
  node migration-plan/tools/mp <command> [...]

Start / finish (the whole agent loop is: mp next → work → mp handoff → mp done)
  next [ID]                                 sync, resume your WP or claim the top ready one, print its brief
  handoff [--file F]                        set the Handoff notes from stdin (heredoc) or a file
  done [--log "..."] [--tick] [--no-check]  tick boxes, add the work-log line, commit plan files, rebase,
                                            ownership + full checks, merge into the integration branch, row done
  release <ID> [--stuck --reason "..."]     back to todo (WIP branch kept); --stuck parks it for the human

Working
  brief <ID>                                the brief again (mp next already printed it)
  check [--related]                         typecheck, lint, tests, prettier on changed files; condensed output
  fmt                                       prettier --write on the web files you changed
  test <file...>                            vitest run for some files (dot reporter, condensed)
  e2e [spec...]                             Playwright (preinstalled Chromium), --trace off
  pnpm <args...>                            pnpm in web/ with the right Node; exec -- <cmd...> [--cwd repo|web|harness]
  setup [--wait|--status|--harness|--force] Node/pnpm/deps/mongod (started in the background at session start)
  log "<text>" · tick                       work-log line · tick open boxes (done --log/--tick do both)
  adopt <path...> --reason "..."            take over files of a done WP (or unowned) into your Owns; logged
  decide <slug> --title "..." (stdin text)  record a decision instead of asking the human (never blocks)
  note <TO> <slug> --from <ID> [--title T]  message to another WP (or ALL)
  owns-check [ID]                           ownership diff check (mp done runs it)

Legacy answers (never read big files whole)
  sql <name...> | sql --on <table> | sql --list [table|view|trigger]   legacy schema objects
  php <Class>[::method]                     a PHP method (or a class's method list)
  page </route | WP>  [--no-outline]        UI capture notes + Blade controls/strings + view-JS API calls/events
  fixture <fx> [name] [col=val|col~x ...] [--cols a,b] [--limit N]   fixture snapshot rows (empty|demo|edge)
  sqlite <fx> "<SQL>"                       SQL on a copy of a fixture DB (legacy SQL functions registered)
  oracle up [fx|_fresh] | api <M> <path> [json] | down | status   the running legacy PHP app (Docker)
  ref <api|routes|tables|views|triggers|perm|settings|...> [terms]  reference rows
  section <file> [heading]                  one markdown section (or the heading list)
  nextdoc <terms...> | nextdoc <doc.md> [heading]   docs of the installed Next.js (web/AGENTS.md): search, then one section

Plan
  ready [--all] · status [--release R] [--status S] [ID...] · review (decisions and questions for the human)
  claim <ID> [--dry-run] · block <ID> --note <path> · touch <ID> · launch
  graph [--check] · digest [--check] · lint [--commits <range>]
`;

function parseArgs(argv) {
  const pos = [], o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      if (i + 1 < argv.length && !argv[i + 1].startsWith('--') && !['all', 'check', 'dryRun', 'related', 'noCheck', 'force', 'escalate', 'allowLarge', 'tick', 'stuck', 'wait', 'background', 'quiet', 'harness', 'full', 'noOutline'].includes(k)) o[k] = argv[++i];
      else o[k] = true;
    } else pos.push(a);
  }
  return { pos, o };
}

const row = (r, extra = '') => `${r.id.padEnd(9)} ${r.status.padEnd(11)} ${`${r.model}/${r.effort}`.padEnd(14)} ${r.release.padEnd(4)} ${r.size}  ${r.title}${extra}`;

function readyCmd(o) {
  const st = liveStatus();
  const ranked = rankedReady(st);
  const human = ranked.filter((x) => isGate(x.r));
  const agents = ranked.filter((x) => !isGate(x.r));
  const out = agents.length ? agents.map((x) => row(x.r, `${x.crit ? '  [critical path]' : ''}${x.unblocks ? `  (unblocks ${x.unblocks})` : ''}${stuckNotes(x.r.id).length ? `  PARKED: notes/${stuckNotes(x.r.id)[0]}` : ''}`)) : ['No WP is ready.'];
  if (human.length) out.push('', `Waiting on the human: ${human.map((x) => x.r.id).join(', ')}`);
  return out.join('\n');
}

function statusCmd(pos, o) {
  const st = liveStatus();
  let rows = st.rows;
  if (pos.length) rows = rows.filter((r) => pos.includes(r.id));
  if (o.release) rows = rows.filter((r) => r.release === o.release);
  if (o.status) rows = rows.filter((r) => r.status === o.status);
  if (o.model) rows = rows.filter((r) => r.model === modelFamily(o.model));
  return rows.map((r) => row(r, r.owner !== '—' ? `  @${r.owner}` : '') + (pos.length ? `\n          deps: ${depsOf(st, r).map((d) => `${d}${isDone(st, d) ? '✓' : ''}`).join(', ') || '—'}${isReady(st, r) ? '  → ready' : ''}` : '')).join('\n') || 'no rows';
}

function launchCmd() {
  const { tier } = settings();
  return [`Every WP is sized for ${tier.model}/${tier.effort} (model id ${MODEL_IDS[tier.model] || tier.model}).`, 'Start an agent with the prompt in migration-plan/AGENT_PROMPT.md (byte-identical every time), e.g.:',
    `  claude --model ${tier.model} --effort ${tier.effort} "$(sed -n '/^\`\`\`text$/,/^\`\`\`$/p' migration-plan/AGENT_PROMPT.md | sed '1d;$d')"`,
    'Cloud session: create_session with that model, effort and prompt.'].join('\n');
}

export async function main(argv) {
  const [cmd, ...rest] = argv;
  const { pos, o } = parseArgs(rest);
  const print = (s) => s && process.stdout.write(s.endsWith('\n') ? s : s + '\n');
  try {
    switch (cmd) {
      case 'ready': print(readyCmd(o)); break;
      case 'status': print(statusCmd(pos, o)); break;
      case 'launch': print(launchCmd()); break;
      case 'next': print(next(pos[0], o).message); break;
      case 'handoff': print(handoff(pos[0], o).message); break;
      case 'log': print(log(pos.join(' '), o).message); break;
      case 'tick': print(tick(pos[0]).message); break;
      case 'adopt': print(adopt(pos, o).message); break;
      case 'decide': print(decide(pos[0], o).message); break;
      case 'review': print(review()); break;
      case 'fmt': print(fmt().message); break;
      case 'setup':
        if (o.status) print(setupStatus());
        else if (o.background) print(setupBackground());
        else if (o.wait) print(ensureSetup({ quiet: false }) || 'setup ok');
        else { const m = setup({ harness: !!o.harness, force: !!o.force }); if (!o.quiet) print(m); }
        break;
      case 'pnpm': print(exec('pnpm', rest, { name: 'pnpm' }).message); break;
      case 'exec': { const i = rest.indexOf('--'); const cmd = i >= 0 ? rest.slice(i + 1) : pos; if (!cmd.length) throw new MpError('usage: mp exec [--cwd repo|web|harness] [--tail N] -- <cmd> [args...]'); print(exec(cmd[0], cmd.slice(1), { cwd: o.cwd || 'web', tail: o.tail ? Number(o.tail) : 15 }).message); break; }
      case 'test': print(exec('pnpm', ['exec', 'vitest', 'run', '--reporter=dot', ...pos.map((f) => f.replace(/^web\//, ''))], { name: 'test', tail: 6, env: { CI: '1' } }).message); break;
      case 'e2e': print(exec('pnpm', ['exec', 'playwright', 'test', '--trace', 'off', '--reporter=line', ...pos.map((f) => f.replace(/^web\//, ''))], { name: 'e2e', tail: 8 }).message); break;
      case 'fixture': print(fixture(pos, o)); break;
      case 'sqlite': print(sqlite(pos, o)); break;
      case 'oracle': print(oracle(pos, o)); break;
      case 'page': print(page(pos, o)); break;
      case 'nextdoc': print(nextdoc(rest)); break;
      case 'brief': { const b = brief(pos[0], o.budget ? { budget: Number(o.budget) } : {}); print(b.text); break; }
      case 'sql': print(sql(rest)); break;
      case 'php': print(php(rest)); break;
      case 'ref': print(ref(rest)); break;
      case 'section': print(sectionCmd(rest)); break;
      case 'claim': print(claim(pos[0], o).message + `\nNext: mp brief ${pos[0]}`); break;
      case 'done': print(done(pos[0], o).message); break;
      case 'release': print(release(pos[0], o).message); break;
      case 'block': print(setStatus(pos[0], 'blocked', o).message); break;
      case 'touch': print(setStatus(pos[0], 'in-progress', o).message); break;
      case 'owns-check': print(ownsCheck(pos[0]).message); break;
      case 'check': print(check(o).message); break;
      case 'note': print(note(pos[0], pos[1], o)); break;
      case 'digest': { const changed = digest(o); if (o.check && changed) throw new MpError('notes/DIGEST.md is stale (run mp digest)'); print(o.check ? 'digest up to date' : 'notes/DIGEST.md written'); break; }
      case 'graph': { const ch = generate({ check: !!o.check }); if (o.check && ch.length) throw new MpError(`stale: ${ch.join(', ')} (run mp graph)`); print(ch.length ? `${o.check ? 'stale' : 'updated'}: ${ch.length} files` : 'graph up to date'); break; }
      case 'lint': {
        const { errors, warnings } = lint({ commits: o.commits || null });
        if (digest({ check: true })) errors.push('notes/DIGEST.md is stale (run mp digest)');
        warnings.forEach((w) => print(`warning: ${w}`));
        errors.forEach((e) => print(`error: ${e}`));
        if (errors.length) throw new MpError(`lint: ${errors.length} error(s)`);
        print(`lint ok (${warnings.length} warning(s))`);
        break;
      }
      case undefined: case 'help': case '--help': case '-h': print(HELP); break;
      default: throw new MpError(`unknown command ${cmd}\n\n${HELP}`);
    }
  } catch (e) {
    process.stderr.write(`mp: ${e.message}\n`);
    process.exitCode = typeof e.code === 'number' ? e.code : 1;
  }
}

export { releaseIdx, metrics };

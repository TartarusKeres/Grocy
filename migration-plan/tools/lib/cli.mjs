// Command-line entry for `mp`.
import { parseStatus, rankedReady, isReady, isGate, depsOf, isDone, modelFamily, releaseIdx, MODEL_IDS, metrics } from './plan.mjs';
import { sql, php, ref, sectionCmd } from './extract.mjs';
import { brief } from './brief.mjs';
import { generate } from './generate.mjs';
import { lint, digest, note } from './lint.mjs';
import { claim, done, release, setStatus, ownsCheck, check, MpError } from './workflow.mjs';

const HELP = `mp — migration-plan helper (zero dependencies). Run from anywhere in the repo:
  node migration-plan/tools/mp <command> [...]

Picking and claiming (PROTOCOL 3–4)
  ready [--model M] [--effort E] [--all]   ready WPs, ranked; only those sized for M/E unless --all
  status [--release R] [--status S] [--model M] [ID...]   compact rows (instead of reading STATUS.md)
  launch <ID>                               exact model/effort/prompt to start an agent for a WP (human)
  claim <ID> --model M --effort E [--agent A] [--slug S] [--dry-run]
                                            refuses unless M/E match the WP's Model/Effort

Working (PROTOCOL 5–7)
  brief <ID> [--budget N]                   everything you need to start; replaces reading plan files
  sql <name...> | sql --list [table|view|trigger] | sql --on <table>
  php <Class|path>[::method] ...            one PHP method (or the method list of a class)
  ref <api|routes|tables|views|triggers|perm|settings|...> [terms...]   matching reference rows
  section <file> [heading]                  one markdown section (or the heading list)
  check [--related]                         web checks with condensed output (full log in .mp/logs)
  owns-check [ID]                           PROTOCOL 5.7 ownership diff check
  note <TO> <slug> --from <ID> [--urgency U] [--title T]

Finishing (PROTOCOL 9–11)
  done [ID] [--no-check] [--force]          rebase, checks, ownership, merge (or PR), STATUS done
  release <ID> [--escalate --reason "..."]  back to todo; --escalate moves the WP up one tier
  block <ID> --note <path>  |  touch <ID>   block, or refresh the claim date / unblock

Plan maintenance (human or plan: commits)
  graph [--check]                           regenerate WP headers, phase tables/graphs, waves, RELEASES.md
  digest [--check]                          regenerate notes/DIGEST.md from notes/ALL__*.md
  lint [--commits <range>]                  consistency checks (CI)
`;

function parseArgs(argv) {
  const pos = [], o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      if (i + 1 < argv.length && !argv[i + 1].startsWith('--') && !['all', 'check', 'dryRun', 'related', 'noCheck', 'force', 'escalate', 'allowLarge'].includes(k)) o[k] = argv[++i];
      else o[k] = true;
    } else pos.push(a);
  }
  return { pos, o };
}

const row = (r, extra = '') => `${r.id.padEnd(9)} ${r.status.padEnd(11)} ${`${r.model}/${r.effort}`.padEnd(14)} ${r.release.padEnd(4)} ${r.size}  ${r.title}${extra}`;

function readyCmd(o) {
  const st = parseStatus();
  const model = o.model ? modelFamily(o.model) : null;
  const ranked = rankedReady(st);
  const human = ranked.filter((x) => isGate(x.r));
  let agents = ranked.filter((x) => !isGate(x.r));
  const fits = (r) => (!model || r.model === model) && (!o.effort || r.effort === o.effort);
  const shown = o.all ? agents : agents.filter((x) => fits(x.r));
  const out = [];
  if (shown.length) out.push(...shown.map((x) => row(x.r, `${x.crit ? '  [critical path]' : ''}${x.unblocks ? `  (unblocks ${x.unblocks})` : ''}`)));
  else out.push(model ? `No ready WP is sized for ${model}${o.effort ? '/' + o.effort : ''}. Stop and report this (PROTOCOL 3). Ready for other tiers: ${agents.map((x) => `${x.r.id} (${x.r.model}/${x.r.effort})`).join(', ') || 'none'}` : 'No WP is ready.');
  if (human.length) out.push('', `Waiting on the human: ${human.map((x) => x.r.id).join(', ')}`);
  return out.join('\n');
}

function statusCmd(pos, o) {
  const st = parseStatus();
  let rows = st.rows;
  if (pos.length) rows = rows.filter((r) => pos.includes(r.id));
  if (o.release) rows = rows.filter((r) => r.release === o.release);
  if (o.status) rows = rows.filter((r) => r.status === o.status);
  if (o.model) rows = rows.filter((r) => r.model === modelFamily(o.model));
  return rows.map((r) => row(r, r.owner !== '—' ? `  @${r.owner}` : '') + (pos.length ? `\n          deps: ${depsOf(st, r).map((d) => `${d}${isDone(st, d) ? '✓' : ''}`).join(', ') || '—'}${isReady(st, r) ? '  → ready' : ''}` : '')).join('\n') || 'no rows';
}

function launchCmd(id) {
  const st = parseStatus();
  const r = st.byId[id];
  if (!r) throw new MpError(`unknown WP ${id}`);
  if (isGate(r)) return `${id} is a human gate.`;
  const prompt = `You are a migration agent on the Grocy migration. Follow CLAUDE.md. Claim WP ${id} if it is ready (node migration-plan/tools/mp claim ${id} --model ${r.model} --effort ${r.effort}); otherwise stop and report. Then run mp brief ${id} and do the work.`;
  return [
    `${id} · ${r.title}`, `Sized for: ${r.model} / ${r.effort} (model id ${MODEL_IDS[r.model]})`, isReady(st, r) ? 'Ready now.' : `Not ready yet (status ${r.status}; waiting on ${depsOf(st, r).filter((d) => !isDone(st, d)).join(', ')}).`, '',
    'Claude Code CLI:', `  claude --model ${r.model} --effort ${r.effort} "${prompt}"`, '',
    'Cloud session (create_session): ', `  model=${MODEL_IDS[r.model]} effort=${r.effort}`, `  prompt: ${prompt}`,
  ].join('\n');
}

export async function main(argv) {
  const [cmd, ...rest] = argv;
  const { pos, o } = parseArgs(rest);
  const print = (s) => s && process.stdout.write(s.endsWith('\n') ? s : s + '\n');
  try {
    switch (cmd) {
      case 'ready': print(readyCmd(o)); break;
      case 'status': print(statusCmd(pos, o)); break;
      case 'launch': print(launchCmd(pos[0])); break;
      case 'brief': { const b = brief(pos[0], o.budget ? { budget: Number(o.budget) } : {}); print(b.text); break; }
      case 'sql': print(sql(rest)); break;
      case 'php': print(php(rest)); break;
      case 'ref': print(ref(rest)); break;
      case 'section': print(sectionCmd(rest)); break;
      case 'claim': print(claim(pos[0], o).message); break;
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

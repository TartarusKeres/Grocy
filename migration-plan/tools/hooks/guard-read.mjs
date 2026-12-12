#!/usr/bin/env node
// Claude Code PreToolUse hook: block whole-file reads of the plan's largest files and point to `mp`.
// Exit code 2 blocks the tool call and shows stderr to the agent. Set MP_GUARD=off to disable.
import fs from 'node:fs';

if (process.env.MP_GUARD === 'off') process.exit(0);
let input;
try { input = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { process.exit(0); }
const tool = input.tool_name;
const ti = input.tool_input || {};

const RULES = [
  [/migration-plan\/reference\/legacy-schema\.sql$/, 'mp sql <view|table|trigger> (or mp sql --list / --on <table>)'],
  [/migration-plan\/STATUS\.md$/, 'mp ready / mp status [ID...]'],
  [/migration-plan\/PROTOCOL\.md$/, 'CLAUDE.md has the rules; mp section PROTOCOL.md <number>'],
  [/migration-plan\/reference\/(?!README)[\w-]+\.md$/, 'mp ref <name> <terms...>'],
  [/(^|\/)services\/StockService\.php$/, 'mp php StockService (method list) / mp php StockService::<method>'],
  [/(^|\/)localization\/[^/]+\.pot?$/, 'nothing: the app is English only (ADR-011)'],
];
const hit = (p) => RULES.find(([re]) => re.test(p));

if (tool === 'Read') {
  const r = ti.file_path && hit(ti.file_path);
  if (r && !ti.limit) {
    process.stderr.write(`Blocked by the migration-plan read guard: do not read ${ti.file_path} whole. Use: node migration-plan/tools/${r[1]}. (A targeted Read with offset/limit is allowed.)\n`);
    process.exit(2);
  }
} else if (tool === 'Bash') {
  const cmd = String(ti.command || '');
  const m = cmd.match(/\b(cat|less|more|bat|nl)\s+([^|;&>]+)/g) || [];
  for (const seg of m) {
    for (const tok of seg.split(/\s+/).slice(1)) {
      const r = hit(tok.replace(/^["']|["']$/g, ''));
      if (r) {
        process.stderr.write(`Blocked by the migration-plan read guard: do not print ${tok} whole. Use: node migration-plan/tools/${r[1]}.\n`);
        process.exit(2);
      }
    }
  }
}
process.exit(0);

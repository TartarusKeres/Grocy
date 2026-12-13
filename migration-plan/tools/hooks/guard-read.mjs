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
// Large legacy files (> 12 KB): outline commands instead of whole reads.
const BIG = [
  [/(^|\/)views\/[\w.-]+\.blade\.php$/, 'mp page </route | WP> (controls, strings, plus the UI capture note); a part: Read with offset/limit'],
  [/(^|\/)public\/viewjs\/[\w.-]+\.js$/, 'mp page </route | WP> (API calls, events, functions with line numbers); a part: Read with offset/limit'],
  [/(^|\/)(services|controllers)\/[\w/.-]+\.php$/, 'mp php <Class> (method list) / mp php <Class>::<method>'],
];
RULES.push(
  [/(^|\/)oracle\/fixtures\/\w+\/(dump|views)\/\w+\.json$/, 'mp fixture <fixture> <table|view> [col=val ...] [--cols a,b]'],
  [/(^|\/)oracle\/fixtures\/\w+\/grocy\.db$/, 'mp sqlite <fixture> "<SQL>"'],
);
const big = (p) => {
  const r = BIG.find(([re]) => re.test(p));
  if (!r) return null;
  try { return fs.statSync(p).size > 12000 ? r : null; } catch { return null; }
};
const hit = (p) => RULES.find(([re]) => re.test(p)) || big(p);

if (tool === 'Read') {
  const r = ti.file_path && hit(ti.file_path);
  if (r && !ti.limit) {
    process.stderr.write(`Blocked by the migration-plan read guard: do not read ${ti.file_path} whole. Use: node migration-plan/tools/${r[1]}. (A targeted Read with offset/limit is allowed.)\n`);
    process.exit(2);
  }
} else if (tool === 'Bash') {
  // Heredoc bodies are data (scripts, file contents), not commands: drop them before matching.
  const cmd = String(ti.command || '').replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2\s*(?=\n|$)/g, '');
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

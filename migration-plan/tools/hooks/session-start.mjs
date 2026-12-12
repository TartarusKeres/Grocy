#!/usr/bin/env node
// Claude Code SessionStart hook: record the session's model (if the hook input carries it) for `mp claim`,
// so a claim cannot be made with a model the session does not run.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
let input = {};
try { input = JSON.parse(fs.readFileSync(0, 'utf8')); } catch { /* no input */ }
const model = typeof input.model === 'string' ? input.model : input.model && (input.model.id || input.model.name);
const dir = path.join(repo, '.mp');
fs.mkdirSync(dir, { recursive: true });
if (model) fs.writeFileSync(path.join(dir, 'session-model'), String(model) + '\n');
else fs.rmSync(path.join(dir, 'session-model'), { force: true });
process.exit(0);

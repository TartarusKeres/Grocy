#!/usr/bin/env node
// Claude Code SessionStart hook: start the web toolchain setup (Node from web/.nvmrc, pnpm, web deps, mongod)
// in the background so it is ready by the time the agent first runs `mp check`. mp commands wait for it.
// Prints one line (it enters the agent's context). Set MP_SETUP=off to skip.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.env.MP_SETUP === 'off') process.exit(0);
const here = path.dirname(fileURLToPath(import.meta.url));
try {
  const { setupBackground, setupStatus } = await import(path.join(here, '..', 'lib', 'env.mjs'));
  const st = setupStatus();
  process.stdout.write(`mp: ${st.startsWith('setup ok') ? 'toolchain ready' : setupBackground()}\n`);
} catch (e) {
  process.stdout.write(`mp: background setup not started (${e.message}); run node migration-plan/tools/mp setup\n`);
}
process.exit(0);

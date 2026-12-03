#!/usr/bin/env node
/**
 * typecheck.mjs — thin TYPE GATE wrapper.
 *
 * Runs `tsc --noEmit` with the consumer's own typescript (resolved from cwd, not via npx),
 * streams its output, then exits with tsc's exit code. No network fetch happens, and a
 * project without typescript gets a clear message. This is the type gate: it validates
 * emitted JSX against the consumer's installed Fuselage types. It doesn't know anything
 * about Fuselage values — correctness comes from the consumer's own TypeScript project and
 * installed Fuselage type declarations.
 *
 * Usage:
 *   node typecheck.mjs                     # uses tsconfig.json in cwd
 *   node typecheck.mjs -p tsconfig.app.json
 *   node typecheck.mjs --project tsconfig.app.json
 */

import { spawn } from 'child_process';
import { createRequire } from 'module';
import { join } from 'path';
import { pathToFileURL } from 'url';
import { argv, exit } from 'process';

let tscPath;
try {
  tscPath = createRequire(pathToFileURL(join(process.cwd(), 'package.json')).href).resolve('typescript/bin/tsc');
} catch {
  process.stderr.write('typecheck: typescript is not installed in this project. It is a required peer dependency of fuselage-craft: npm install -D typescript\n');
  exit(1);
}

const child = spawn(process.execPath, [tscPath, '--noEmit', ...argv.slice(2)], {
  stdio: 'inherit',
});

child.on('close', (code) => {
  exit(code ?? 1);
});

child.on('error', (err) => {
  process.stderr.write(`typecheck.mjs: failed to spawn tsc: ${err.message}\n`);
  exit(1);
});

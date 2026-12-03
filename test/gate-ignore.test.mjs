/**
 * Regression test: .fuselage-craft/ignore.md must suppress gate findings when the
 * gate runs from the consumer root with a relative target. Findings carry paths
 * relative to cwd, so `path: src/bad.tsx` matches.
 *
 * Writes fixtures/consumer/.fuselage-craft/ignore.md and removes it in a finally
 * block. The .fuselage-craft directory is removed only if this test created it.
 *
 * Run via: node test/run-tests.mjs (from repo root)
 */

import { spawnSync } from 'child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const consumer = join(repoRoot, 'fixtures', 'consumer');
const ignoreDir = join(consumer, '.fuselage-craft');
const ignoreFile = join(ignoreDir, 'ignore.md');

const IGNORE_MD = `## fuselage-craft-gate/no-raw-color

- path: src/bad.tsx
  reason: test
`;

if (existsSync(ignoreFile)) {
  throw new Error(`gate-ignore: ${ignoreFile} already exists; move it aside and rerun`);
}

const createdDir = !existsSync(ignoreDir);
try {
  mkdirSync(ignoreDir, { recursive: true });
  writeFileSync(ignoreFile, IGNORE_MD);

  // The gate exits 1 on bad.tsx (unsuppressed errors), so read stdout regardless of status.
  const run = spawnSync(
    process.execPath,
    [join(repoRoot, 'bin', 'fuselage-gate.mjs'), 'src/bad.tsx'],
    { cwd: consumer, encoding: 'utf8', timeout: 180000 },
  );
  const out = run.stdout ?? '';
  if (!out.includes('suppressed 2 finding(s)')) {
    throw new Error(
      `gate-ignore: expected "suppressed 2 finding(s)" in gate stdout.\n` +
        `stdout:\n${out}\nstderr:\n${run.stderr ?? ''}\nspawn error: ${run.error?.message ?? 'none'}`,
    );
  }
} finally {
  rmSync(ignoreFile, { force: true });
  if (createdDir) rmSync(ignoreDir, { recursive: true, force: true });
}

console.log('gate-ignore: relative-path ignore.md suppresses 2 findings');

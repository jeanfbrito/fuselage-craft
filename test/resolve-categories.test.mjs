/**
 * Tests for src/resolve.mjs — every category resolves against the real Fuselage
 * installed in fixtures/consumer.
 *
 * A Fuselage or fuselage-tokens release that moves a data file or re-exports a
 * type differently turns a category `unavailable` without an error; this suite
 * turns that into a failure. Spawns the bin with cwd = fixture (the resolver
 * anchors on process.cwd()), like resolve-theme-colors.test.mjs.
 *
 * Run via: node test/run-tests.mjs (from repo root)
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const fixtureDir = resolve(repoRoot, 'fixtures/consumer');
const binPath = resolve(repoRoot, 'bin/fuselage-resolve.mjs');

const all = JSON.parse(
  execFileSync('node', [binPath, 'all', '--json'], { cwd: fixtureDir, encoding: 'utf8' }),
);

for (const [category, result] of Object.entries(all.categories)) {
  assert.notEqual(
    result.status,
    'unavailable',
    `category "${category}" is unavailable against the fixture: ${result.reason}`,
  );
}

// Fuselage re-exports components through barrels (`export { default as Button }`);
// the components category must follow those aliases.
for (const name of ['Box', 'Button']) {
  assert.ok(
    all.categories.components.data.includes(name),
    `components category must include ${name}`,
  );
}

// zIndex layers are names only, lowest to highest (fuselage-tokens >=0.37).
{
  const { status, data } = all.categories.zindex;
  assert.equal(status, 'ok', 'zindex must resolve from the fixture tokens');
  assert.ok(data.length > 1 && data.every((n) => typeof n === 'string'), `zindex data: ${JSON.stringify(data)}`);
  const layers = JSON.parse(readFileSync(resolve(fixtureDir, 'node_modules/@rocket.chat/fuselage-tokens/dist/zIndex.json'), 'utf8'));
  const levels = data.map((n) => layers[n]);
  assert.ok(levels.every((v, i) => i === 0 || v > levels[i - 1]), `zindex must be lowest first: ${JSON.stringify(data)}`);
}

console.log('resolve-categories: all tests passed');

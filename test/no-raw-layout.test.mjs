/**
 * Tests for src/eslint-plugin/no-raw-layout.mjs, and for its file scoping in
 * src/eslint.config.mjs (screens count, layout/ containers do not).
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');

const req = createRequire(resolve(repoRoot, 'package.json'));
const { RuleTester } = req('eslint');
const tseslint = req('typescript-eslint');

import rule from '../src/eslint-plugin/no-raw-layout.mjs';

const tester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true }, project: false },
  },
});

const err = (name) => ({ messageId: 'rawLayout', data: { name } });

tester.run('no-raw-layout', rule, {
  valid: [
    // A named container and Fuselage components that are not layout primitives
    { code: `import { Text } from '@rocket.chat/fuselage'; <SettingsSection><Text /></SettingsSection>;` },
    // A Box that does not come from Fuselage
    { code: `import { Box } from './my-box'; <Box />;` },
    // A DOM element outside the counted set
    { code: `<ul><li /></ul>;` },
    // A custom primitives list replaces the default
    { code: `import { Box } from '@rocket.chat/fuselage'; <Box />;`, options: [{ primitives: ['Stack'] }] },
  ],
  invalid: [
    { code: `<div />;`, errors: [err('div')] },
    { code: `<section><span /></section>;`, errors: [err('section'), err('span')] },
    { code: `import { Box, Stack } from '@rocket.chat/fuselage'; <Box><Stack /></Box>;`, errors: [err('Box'), err('Stack')] },
    // Aliased import
    { code: `import { Box as FBox } from '@rocket.chat/fuselage'; <FBox />;`, errors: [err('FBox')] },
    // Namespace import
    { code: `import * as F from '@rocket.chat/fuselage'; <F.Stack />;`, errors: [err('F.Stack')] },
  ],
});

// ─── Scoping through the real gate config ─────────────────────────────────────
// SettingsScreen.tsx (a screen) has 3 raw layout elements; its layout/ container has none.
{
  const run = (file) =>
    spawnSync('node', [resolve(repoRoot, 'bin/fuselage-gate.mjs'), file], {
      cwd: resolve(repoRoot, 'fixtures/consumer'),
      encoding: 'utf8',
    });
  const screen = run('src/views/settings/SettingsScreen.tsx');
  const hits = screen.stdout.split('\n').filter((l) => l.includes('[fuselage-craft-gate/no-raw-layout]'));
  assert.equal(hits.length, 3, `screen: expected 3 no-raw-layout warnings, got:\n${screen.stdout}`);
  assert.equal(screen.status, 0, 'no-raw-layout warns; it must not fail the gate');

  const container = run('src/views/settings/layout/SettingsSection.tsx');
  assert.ok(!container.stdout.includes('no-raw-layout'), `layout/ container must not be counted:\n${container.stdout}`);

  const outside = run('src/good.tsx');
  assert.ok(!outside.stdout.includes('no-raw-layout'), 'files outside views/screens/pages are not counted');
}

console.log('no-raw-layout: all tests passed');

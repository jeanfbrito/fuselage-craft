/**
 * Tests for src/eslint-plugin/no-raw-layout.mjs, and for its file scoping in
 * src/eslint.config.mjs (screens count, layout/ containers do not).
 */

import assert from 'node:assert/strict';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');

const req = createRequire(resolve(repoRoot, 'package.json'));
const { RuleTester, ESLint } = req('eslint');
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
    // An import below its first use (imports are hoisted)
    { code: `const A = () => <Box />; import { Box } from '@rocket.chat/fuselage';`, errors: [err('Box')] },
  ],
});

// ─── Scoping through the real gate config ─────────────────────────────────────
// SettingsScreen.tsx (a screen) has 3 raw layout elements; its layout/ container
// has none; good.tsx is not a screen. Lint only: no tsc, no companion check.
{
  const fixture = resolve(repoRoot, 'fixtures/consumer');
  const eslint = new ESLint({ overrideConfigFile: resolve(repoRoot, 'src/eslint.config.mjs'), cwd: fixture });
  const files = {
    screen: 'src/views/settings/SettingsScreen.tsx',
    container: 'src/views/settings/layout/SettingsSection.tsx',
    outside: 'src/good.tsx',
  };
  const results = await eslint.lintFiles(Object.values(files));
  const count = (rel) =>
    results
      .find((r) => r.filePath === resolve(fixture, rel))
      .messages.filter((m) => m.ruleId === 'fuselage-craft-gate/no-raw-layout' && m.severity === 1).length;
  assert.equal(count(files.screen), 3, 'screen: 3 no-raw-layout warnings');
  assert.equal(count(files.container), 0, 'layout/ container must not be counted');
  assert.equal(count(files.outside), 0, 'files outside views/screens/pages are not counted');
}

console.log('no-raw-layout: all tests passed');

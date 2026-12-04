/**
 * Tests for src/eslint-plugin/no-stale-version-workaround.mjs
 *
 * The two invalid cases with real text are the comments a Fuselage 2 / icons
 * 0.53 upgrade left in Rocket.Chat.Electron. Both passed the type and lint
 * gates; one kept an image viewer's arrows swapped.
 */

import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const repoRoot = resolve(__dirname, '..');

const req = createRequire(resolve(repoRoot, 'package.json'));
const { RuleTester } = req('eslint');
const tseslint = req('typescript-eslint');

import rule from '../src/eslint-plugin/no-stale-version-workaround.mjs';

const tester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      ecmaFeatures: { jsx: true },
      project: false,
    },
  },
});

const after = [{ installed: { fuselage: '2.0.0', icons: '0.53.0', 'fuselage-tokens': '0.37.0' } }];
const before = [{ installed: { fuselage: '0.80.0', icons: '0.52.0', 'fuselage-tokens': '0.37.0' } }];

const ICONS_COMMENT = `// shortcut: icons up to 0.52 draw chevron-left pointing right; swap back with icons 0.53.
const icon = 'chevron-right';`;
// The real one sat in a styled-component template, as a CSS comment.
const FUSELAGE_COMMENT = `const Body = styled.div\`
  /* A person reads as a mention: a gold name with no pill.
     shortcut: Fuselage 0.80 draws the "other" highlight as a grey pill; delete these two variables after the upgrade to Fuselage 2.0, which draws it as core does. */
  & [data-agent-user] { color: inherit; }
\`;`;

tester.run('no-stale-version-workaround', rule, {
  valid: [
    // Before the upgrade, both workarounds are still needed.
    { code: ICONS_COMMENT, filename: 'a.tsx', options: before },
    { code: FUSELAGE_COMMENT, filename: 'a.tsx', options: before },
    // A version above the installed one is still ahead.
    { code: '// TODO: drop this after Fuselage 3.0\nconst a = 1;', filename: 'a.tsx', options: after },
    // A comment that is not a workaround is ignored.
    { code: '// Fuselage 0.80 introduced this prop.\nconst a = 1;', filename: 'a.tsx', options: after },
    // A CSS comment that is not a workaround is ignored.
    { code: 'const B = styled.div`/* Fuselage 0.80 spacing */ & a { color: red; }`;', filename: 'a.tsx', options: after },
    // No live data: no-op.
    { code: ICONS_COMMENT, filename: 'a.tsx' },
    // A package that is not installed is skipped.
    { code: '// hack: fuselage-forms 0.1 lacks a label\nconst a = 1;', filename: 'a.tsx', options: after },
  ],

  invalid: [
    {
      code: ICONS_COMMENT,
      filename: 'a.tsx',
      options: after,
      errors: [{ messageId: 'staleWorkaround', data: { pkg: 'icons', named: '0.53', installed: '0.53.0' } }],
    },
    {
      code: FUSELAGE_COMMENT,
      filename: 'a.tsx',
      options: after,
      errors: [{ messageId: 'staleWorkaround', data: { pkg: 'fuselage', named: '2.0', installed: '2.0.0' }, line: 2, column: 3, endLine: 3 }],
    },
    // "tokens" means fuselage-tokens.
    {
      code: '// workaround: tokens 0.36 lack this color\nconst a = 1;',
      filename: 'a.tsx',
      options: after,
      errors: [{ messageId: 'staleWorkaround', data: { pkg: 'fuselage-tokens', named: '0.36', installed: '0.37.0' } }],
    },
  ],
});

console.log('no-stale-version-workaround: all tests passed');

/**
 * Tests for src/eslint-plugin/no-deprecated-fuselage-prop.mjs
 * and resolve.mjs parseDeprecationReplacement / resolveDeprecatedProps.
 */

import { createRequire } from 'module';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import assert from 'assert';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '..');
const req = createRequire(resolve(repoRoot, 'package.json'));
const { RuleTester } = req('eslint');
const tseslint = req('typescript-eslint');

import rule from '../src/eslint-plugin/no-deprecated-fuselage-prop.mjs';
import { parseDeprecationReplacement } from '../src/resolve.mjs';

// ─── parseDeprecationReplacement ──────────────────────────────────────────────

assert.equal(parseDeprecationReplacement('Use `variant="primary"` instead.'), 'variant="primary"');
assert.equal(parseDeprecationReplacement('`small` is the default size.'), null);
assert.equal(parseDeprecationReplacement(undefined), null);

// ─── RuleTester ───────────────────────────────────────────────────────────────

const deprecatedProps = [
  { component: 'Button', prop: 'primary', replacement: 'variant="primary"' },
  { component: 'Menu', prop: 'small', replacement: null, note: '`small` is the default size.' },
];
const options = [{ deprecatedProps }];

const tester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true } },
  },
});

tester.run('no-deprecated-fuselage-prop', rule, {
  valid: [
    // NO-OP without injected data
    { code: `import { Button } from '@rocket.chat/fuselage'; <Button primary />;` },
    { code: `import { Button } from '@rocket.chat/fuselage'; <Button primary />;`, options: [{ deprecatedProps: [] }] },
    // replacement form is fine
    { code: `import { Button } from '@rocket.chat/fuselage'; <Button variant='primary' />;`, options },
    // same-named component from another package is not Fuselage
    { code: `import { Button } from 'other-ui'; <Button primary />;`, options },
    // local component, no import
    { code: `const Button = () => null; <Button primary />;`, options },
    // namespace of another package
    { code: `import * as F from 'other-ui'; <F.Button primary />;`, options },
  ],
  invalid: [
    {
      code: `import { Button } from '@rocket.chat/fuselage'; <Button primary>Save</Button>;`,
      options,
      errors: [{ messageId: 'deprecatedProp', data: { prop: 'primary', component: 'Button', replacement: 'variant="primary"' } }],
    },
    {
      // aliased import
      code: `import { Button as B } from '@rocket.chat/fuselage'; <B primary />;`,
      options,
      errors: [{ messageId: 'deprecatedProp' }],
    },
    {
      // namespace import
      code: `import * as F from '@rocket.chat/fuselage'; <F.Button primary />;`,
      options,
      errors: [{ messageId: 'deprecatedProp' }],
    },
    {
      // no replacement → quote the tag text
      code: `import { Menu } from '@rocket.chat/fuselage'; <Menu small />;`,
      options,
      errors: [{ messageId: 'deprecatedPropNote', data: { prop: 'small', component: 'Menu', note: '`small` is the default size.' } }],
    },
  ],
});

// ─── Integration: live data from the fixture's installed Fuselage ─────────────

{
  const out = execFileSync('node', [resolve(repoRoot, 'bin/fuselage-resolve.mjs'), 'deprecated', '--json'], {
    cwd: resolve(repoRoot, 'fixtures/consumer'),
    encoding: 'utf8',
  });
  const { props } = JSON.parse(out);
  assert.equal(props.status, 'ok', `deprecated props unavailable: ${props.reason}`);
  // Fuselage 2.0 removed the deprecated boolean Button/IconButton/Menu props, so the
  // list can be empty; it must still be well-formed. (On 1.0 it held Button.primary.)
  assert.ok(Array.isArray(props.data), 'deprecated props must be an array');
  for (const d of props.data) {
    assert.ok(typeof d.component === 'string' && typeof d.prop === 'string', `malformed entry: ${JSON.stringify(d)}`);
  }
}

console.log('no-deprecated-fuselage-prop: all tests passed');

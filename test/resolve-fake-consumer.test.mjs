/**
 * Runs the real `fuselage-resolve` CLI in a throwaway consumer with a fake,
 * minimal @rocket.chat/fuselage. Covers what the real fixture cannot:
 *
 * 1. resolveDeprecatedProps reads a `@deprecated` prop from installed types.
 *    Fuselage 2.0 ships none, so the fixture no longer exercises the extractor.
 * 2. reconcileCompanions checks the companion copy fuselage loads (its nested
 *    node_modules), not the copy at the consumer root.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = resolve(dirname(fileURLToPath(import.meta.url)), '../bin/fuselage-resolve.mjs');
const root = realpathSync(mkdtempSync(join(tmpdir(), 'fc-fake-consumer-')));

const write = (rel, text) => {
  const abs = join(root, rel);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, text);
};
const pkg = (dir, name, version, extra = {}) =>
  write(join(dir, 'package.json'), JSON.stringify({ name, version, types: './index.d.ts', main: './index.js', ...extra }));
const run = (category) => JSON.parse(execFileSync('node', [cli, category, '--json'], { cwd: root, encoding: 'utf8' }));

try {
  write('package.json', JSON.stringify({ dependencies: { '@rocket.chat/fuselage': '*' } }));

  const fuselage = 'node_modules/@rocket.chat/fuselage';
  pkg(fuselage, '@rocket.chat/fuselage', '9.9.9');
  write(`${fuselage}/index.js`, '');
  write(
    `${fuselage}/index.d.ts`,
    `export interface ButtonProps {
  /** @deprecated Use \`variant="primary"\` instead. */
  primary?: boolean;
  variant?: string;
}
export declare function Button(props: ButtonProps): null;
`,
  );
  write(
    `${fuselage}/dist/fuselage.development.js`,
    `let _rocket_chat_fuselage_hooks = require("@rocket.chat/fuselage-hooks");
_rocket_chat_fuselage_hooks.useOld();
_rocket_chat_fuselage_hooks.useNew();
`,
  );

  // Consumer root: an old hooks without useNew. fuselage's nested copy: the new one.
  for (const [dir, version, names] of [
    ['node_modules/@rocket.chat/fuselage-hooks', '1.0.0', ['useOld']],
    [`${fuselage}/node_modules/@rocket.chat/fuselage-hooks`, '2.0.0', ['useOld', 'useNew']],
  ]) {
    pkg(dir, '@rocket.chat/fuselage-hooks', version);
    write(`${dir}/index.js`, '');
    write(`${dir}/index.d.ts`, names.map((n) => `export declare function ${n}(): void;`).join('\n'));
  }

  // 1. Deprecated prop extractor
  const { props } = run('deprecated');
  assert.equal(props.status, 'ok', `deprecated props unavailable: ${props.reason}`);
  assert.deepEqual(
    props.data.map(({ component, prop, replacement }) => ({ component, prop, replacement })),
    [{ component: 'Button', prop: 'primary', replacement: 'variant="primary"' }],
  );

  // 1b. No fuselage-tokens with a zIndex file: a rule, never `unavailable`
  assert.equal(run('zindex').categories.zindex.status, 'rule');

  // 2. Companion check reads fuselage's nested copy
  const companions = run('check-companions');
  assert.equal(companions.status, 'ok', `companion check: ${JSON.stringify(companions.missing)}`);
  assert.deepEqual(companions.checked['@rocket.chat/fuselage-hooks'], { imports: 2, exports: 2 });
} finally {
  rmSync(root, { recursive: true, force: true });
}

console.log('resolve-fake-consumer: all tests passed');

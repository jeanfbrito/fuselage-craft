/**
 * resolvePkgJson must find a package whose `exports` map omits `./package.json`
 * (@rocket.chat/memo and css-in-js since fuselage 2.0). A plain
 * `require.resolve('<pkg>/package.json')` throws ERR_PACKAGE_PATH_NOT_EXPORTED
 * there, which made the companion check skip those packages.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolvePkgJson } from '../src/resolve.mjs';

const root = realpathSync(mkdtempSync(join(tmpdir(), 'fc-pkgjson-')));
try {
  const write = (pkg, json) => {
    const dir = join(root, 'node_modules', ...pkg.split('/'));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: pkg, version: '1.2.3', ...json }));
    writeFileSync(join(dir, 'index.js'), '');
    return join(dir, 'package.json');
  };
  const closed = write('@x/closed', { exports: { '.': './index.js' } });
  const open = write('@x/open', { main: './index.js' });
  writeFileSync(join(root, 'package.json'), '{}');
  const req = createRequire(join(root, 'package.json'));

  assert.throws(() => req.resolve('@x/closed/package.json'), { code: 'ERR_PACKAGE_PATH_NOT_EXPORTED' });
  assert.equal(resolvePkgJson('@x/closed', req), closed);
  assert.equal(resolvePkgJson('@x/open', req), open);
  assert.throws(() => resolvePkgJson('@x/missing', req), { code: 'MODULE_NOT_FOUND' });
} finally {
  rmSync(root, { recursive: true, force: true });
}

console.log('resolve-pkg-json: all tests passed');

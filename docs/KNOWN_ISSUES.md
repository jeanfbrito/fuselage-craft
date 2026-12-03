# Known Issues

Permanent platform/dependency constraints for fuselage-craft. Each entry: status, workaround,
affected files, reference.

## fuselage 1.0.0 does not load with fuselage-tokens 0.36.0

- Status: fixed for new installs by fuselage 2.0.0 (Rocket.Chat 9.1.0), which declares
  `fuselage-tokens@^0.37.0`; `0.37.0` ships `dist/spacing.json`. Still OPEN for consumers that
  stay on fuselage 1.0.x: fix proposed in RocketChat/Rocket.Chat#43924 (patch changeset for
  fuselage-tokens; needs a backport to `release-9.0.1`).
- Detail: `@rocket.chat/fuselage@1.0.0` loads `@rocket.chat/fuselage-tokens/dist/spacing.json`
  and declares `"@rocket.chat/fuselage-tokens": "^0.36.0"`. The `0.36.0` on npm was published
  from the old RocketChat/fuselage repo and has no `spacing.json`. The Rocket.Chat monorepo
  build that 1.0.0 was made from shipped as `0.36.0-rc.0`; a stable `0.36.0` with
  `spacing.json` cannot be published, because that version number is taken. A plain
  `npm install @rocket.chat/fuselage@latest` therefore fails at load time with
  `Cannot find module '@rocket.chat/fuselage-tokens/dist/spacing.json'`.
- Detection: the companion gate reports
  `@rocket.chat/fuselage-tokens does not export 'dist/spacing.json'`.
- Workaround: pin the tokens to the release fuselage was built with, with an npm override:
  `"@rocket.chat/fuselage-tokens": "0.36.0-rc.0"` in `dependencies` and
  `"overrides": { "@rocket.chat/fuselage-tokens": "$@rocket.chat/fuselage-tokens" }`.
  `0.36.0-rc.0` is `0.36.0` plus the `spacing.*` files. Or upgrade to fuselage 2.0, which
  needs no override. The fixture moved to 2.0.0 in Dec 2026 and dropped the override.
- Affected files: `adapters/claude-code/reference/upgrade.md`.
- Reference: verified Nov 2026 against @rocket.chat/fuselage 1.0.0, fuselage-tokens 0.36.0 /
  0.36.0-rc.0 / 0.37.0-rc.0 tarballs; Dec 2026 against fuselage 2.0.0 + fuselage-tokens 0.37.0
  (`check-companions` passes with no override).
- Runtime proof: with the override, Box, Button (`variant` / `size`), IconButton,
  Field + TextInput, Stack + Text and Margins + Tag render in jsdom with no React errors.
  Without it, the same render stops at the `spacing.json` require.

## fuselage 1.0 cannot load without a DOM

- Status: fixed upstream in fuselage 2.0.0 (a plain `require` in Node loads all exports).
  Affects consumers on 1.0.x only. No workaround in this repo.
- Detail: the 1.0 bundle reads `window.document` at module load (the `OwnerDocument`
  context default). A plain Node import, or server-side rendering with
  `react-dom/server`, fails with `ReferenceError: window is not defined`. Tests that import
  Fuselage need a DOM environment (jsdom or happy-dom) set up before the import.
- Why it matters: `fuselage-gate` does not import Fuselage, so the gate is not affected.
  A consumer that renders on the server or tests in a plain `node` environment is affected.
- Reference: verified Nov 2026 against @rocket.chat/fuselage 1.0.0, Node 22.20.0; Dec 2026
  against 2.0.0 (loads in plain Node).

## Companion check has no coverage on minified-only fuselage installs

- Status: WONTFIX (inherent to minification). Fail-safe, not a false-positive risk.
- Detail: `reconcileCompanions` (`src/resolve.mjs`) reconciles the companion symbols fuselage
  imports against the companion's installed exports by scanning fuselage's compiled bundle. It
  reads symbols from the DEV bundle (`dist/fuselage.development.js`). The webpack build
  (fuselage <0.90) binds `__webpack_require__(/*! @rocket.chat/pkg */ "...")` to a readable
  namespace var (`fuselage_hooks_1.useStableCallback`); the Vite/rolldown build (>=0.90) binds
  `let _rocket_chat_fuselage_hooks = require("@rocket.chat/fuselage-hooks")`. Both shapes are
  read. In the PRODUCTION bundle (`dist/fuselage.production.js`) those names are minified, so
  the extractor returns zero symbols. The companion module-file check
  (`collectCompanionSubpaths`) reads string specifiers, which minification keeps, so it still
  runs on a production-only install.
- Why it is safe: `fuselageJsFiles()` prefers the dev bundle and stops at the first hit, so the
  dev bundle is scanned whenever shipped (the standard `@rocket.chat/fuselage` tarball ships
  both). A prod-only install yields zero extracted symbols -> no false positives. The check must
  emit a "no coverage — rely on runtime launch" note in that case, never a confident pass.
- Workaround: the companion check is a complement, not a guarantee. The load-bearing guarantee
  is co-bumping the whole @rocket.chat/fuselage* + css-in-js + icons + memo family to
  contemporaneous versions PLUS a mandatory runtime app launch (required upgrade done-criterion).
- Affected files: `src/resolve.mjs` (`fuselageJsFiles`, `extractCompanionSymbolsFromBundle`,
  `collectCompanionSubpaths`, `reconcileCompanions`), `src/run-gate.mjs`,
  `adapters/claude-code/reference/upgrade.md`.
- Reference: verified May 2026 against @rocket.chat/fuselage 0.78.0 dist bundles and Nov 2026
  against 1.0.0 (20 symbols, 12 module files) and 2.0.0 (19 symbols over 3 companions, 12
  module files). From 2.0, `@rocket.chat/memo` and `css-in-js` have an `exports` map without
  `./package.json`; `resolvePkgJson` (`src/resolve.mjs`) handles that, else both are skipped.

## Companions without a types entry cannot be reconciled (e.g. @rocket.chat/icons)

- Status: WONTFIX (no type surface to read exports from).
- Detail: reconciliation needs the companion's exported-symbol set, read from its `.d.ts` via
  `resolveTypesEntry` + TS `getExportsOfModule`. `@rocket.chat/icons` ships no `types`/`typings`
  field, so it is recorded under `skipped` rather than false-positived. In practice fuselage only
  uses `icons_1.default` (a default import, no named symbols), so there is nothing to reconcile.
- Why it is safe: skipping a companion with no readable exports avoids reporting every imported
  symbol as "missing". Default-export and dynamic-access usage are invisible to the static check
  by design.
- Workaround: same as above — runtime launch covers default exports and dynamic access.
- Affected files: `src/resolve.mjs` (`resolveTypesEntry`, `reconcileCompanions` skip path).
- Reference: verified May 2026 against @rocket.chat/icons (no types entry) + fuselage 0.78.0.

## Deprecation signal is version-dependent and best-effort

- Status: EXPECTED (inherent to the detection strategy).
- Detail: `no-deprecated-fuselage-export` detects deprecated components via naming patterns
  (`*Legacy` + base) and JSDoc `@deprecated` markers on exports. Fuselage 0.78 stripped JSDoc
  from its `.d.ts` (≈0 occurrences); 1.0 keeps it (`AutoComplete` is marked). The `*Legacy`
  pair only fires when the installed version ships both the `*Legacy` export and its base.
  `*V2` is deliberately NOT auto-flagged (ambiguous promotion direction causes false positives).
- Deprecated PROPS are linted by `no-deprecated-fuselage-prop` (warn), from the `@deprecated`
  JSDoc on the installed prop types. On 0.78 the `.d.ts` has no JSDoc, so the rule finds
  nothing there. It matches components imported from `@rocket.chat/fuselage*` by name or through a
  namespace (`<F.Button>`). A re-export through a local barrel file is not checked.
- Why it is safe: a clean run of `no-deprecated-fuselage-export` does not guarantee zero
  deprecated usage; it proves absence of the `*Legacy` pattern in that version only. Consult
  the installed Fuselage's Storybook and docs for the authoritative list of current vs.
  deprecated APIs.
- Workaround: when auditing or upgrading, check both the gate output AND the Fuselage
  Storybook/docs. Pair `grep '*Legacy'` with Fuselage's official deprecation notices.
- Affected files: `src/eslint-plugin/no-deprecated-fuselage-export.mjs`, `adapters/claude-code/SKILL.md`.
- Reference: verified May 2026 against @rocket.chat/fuselage 0.78.0; Nov 2026 against 1.0.0
  (`SelectLegacy`, `AutoComplete`, `AutoCompleteProps` resolved); Dec 2026 against 2.0.0
  (same three exports; no deprecated props, because 2.0 removed the boolean `Button` /
  `IconButton` / `Menu` props outright, so the type gate reports them).

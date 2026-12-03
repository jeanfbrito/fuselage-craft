# fuselage-craft — maintainer guide

For working **on** this repo. To understand the product, read [README.md](./README.md);
for the skill's runtime behavior read [`adapters/claude-code/SKILL.md`](./adapters/claude-code/SKILL.md);
for engine usage read [`docs/`](./docs/). This file holds the non-obvious constraints for
changing the repo safely.

## What it is

The product is an **agent skill**: the Fuselage design skill for products that *consume*
`@rocket.chat/fuselage` (audit / migrate / upgrade / polish / harden / critique / clarify / adapt / shape / craft). It is two halves:

- **The skill** — [`adapters/claude-code/`](./adapters/claude-code/): `SKILL.md` (laws +
  command router) and `reference/<cmd>.md` (per-command flows). This is the product. Not
  shipped in the npm package; installed by symlink.
- **The engine** — `src/` + `bin/`: the resolver and the gate the skill shells out to (and a
  standalone CI gate). This is what `npm i` ships.

Keep the skill and the engine in lockstep: a command the skill promises must be backed by what
the engine enforces.

## Prime directive — never violate

**Reference, never replicate.** The installed `@rocket.chat/fuselage*` packages are the single
source of truth, resolved live. Never copy, cache, or hardcode a token name, color, dimension,
fontScale, or component name into this repo's logic or output.

- Names → read live via the resolver (`src/resolve.mjs`).
- Values → never checked here; the type gate validates props against the installed types.
- Lint rules stay **value-free**: they ban literal *patterns* (any hex, any px, styled `<div>`,
  inputs outside `<Field>`), never specific Fuselage values.

## Invariants

1. **Every lint rule needs a test.** `src/eslint-plugin/<rule>.mjs` ⇒ `test/<rule>.test.mjs`,
   registered in `test/run-tests.mjs`. `node test/run-tests.mjs` must stay green.
2. **`valid-color-token` is a NO-OP without an injected `palette`.** Standalone `eslint` runs
   have no palette; only `run-gate.mjs` feeds the live one. It must never false-positive
   without data. Preserve that guard.
3. **Runtime externals are peer dependencies.** `eslint`, `typescript`, `typescript-eslint` are
   resolved from the *host* repo (`resolve.mjs` anchors `typescript`; `eslint.config.mjs`
   anchors `typescript-eslint`; `run-gate.mjs` imports `eslint`). They are declared as
   `peerDependencies` so the gate uses the host project's copies.
4. **Box prop forms:** `color=` takes the bare text token (no `font-`: `'default'`, `'hint'`);
   `borderColor=` prepends `stroke-`; `backgroundColor=` takes the full `surface-*` name (or
   bare). `valid-color-token` enforces these, and still checks the `bg=` alias that Fuselage
   <0.83 accepts. Docs and generated code use full prop names only: they work on every version.
5. **`resolve.mjs` access paths are the one manual surface** — package specifiers, token data
   files (root `colors.mjs` / `typography.mjs` before fuselage-tokens 0.34, `dist/*.json` from
   0.34), `Palette` sub-object keys, and re-export alias resolution (`resolveAlias`). If a
   category reports `unavailable` after a Fuselage bump, fix its access path; never hardcode the
   data. `test/resolve-categories.test.mjs` fails when any category is `unavailable` against the
   fixture, so bump the fixture first.
6. **ESM only** (`"type": "module"`), Node `>=20` (volta pins 22.20.0).
7. **Laws and rules stay in lockstep.** Every enforceable law in the SKILL.md / README
   forbidden→use table MUST have a backing lint rule + test, or be explicitly marked
   agent-only / type-gate-enforced. When you add a law, add the rule in the same change.
   Silent gaps ship drift past the gate (media-query and fake-link-button both slipped
   through this way).
8. **Snapshot schema is frozen at v1 once shipped.** Schema changes bump version and add
   migrator; never silently break `readTrend`. File: `src/audit-snapshot.mjs`. Schema covers
   `version`, `timestamp`, `fuselageVersion`, `lintRulesCount`, `findings`, `typecheck`,
   `companions`, `totals`.
9. **Ignore entries require reason.** `.fuselage-craft/ignore.md` entries without `reason:`
   are skipped + warned. The filter logs suppression count to stderr (honesty guard — never
   silently drop findings).

## When you change X, also touch Y (doc fan-out)

- **A lint rule** → rule file + its test + `run-tests.mjs` + the rule table in
  [`docs/eslint-plugin.md`](./docs/eslint-plugin.md) + the laws in `README.md` and `SKILL.md`.
- **A command** → `SKILL.md` router table + adapters/claude-code/reference/<cmd>.md + command table in README.md + adapters/claude-code/README.md + adapters/claude-code/command-metadata.json (purpose field)
- **A CLI flag or behavior** → [`docs/cli.md`](./docs/cli.md).
- **A shipped file or runtime dep** → `package.json` `files` / `peerDependencies`.
- **A snapshot schema field** (`src/audit-snapshot.mjs`) → `src/run-gate.mjs` (envelope assembly) + `adapters/claude-code/reference/audit.md` (rubric dims) + `adapters/claude-code/reference/polish.md` (backlog read) + `docs/cli.md` + `test/audit-snapshot.test.mjs`.
- **The ignore.md format** (`src/ignore-filter.mjs`) → `docs/cli.md` (suppression section) + `test/ignore-filter.test.mjs`.

## Layout

| Path | What |
|------|------|
| `adapters/claude-code/` | The skill — `SKILL.md` (laws + router), `reference/` (per-command flows) |
| `src/resolve.mjs` | Live resolver — token/component/hook introspection via TS types |
| `src/eslint-plugin/` | Eleven value-free lint rules + `index.mjs` |
| `src/run-gate.mjs` | Gate driver — injects the live palette into `valid-color-token`; runs lint, type, and companion checks |
| `src/typecheck.mjs` | `tsc --noEmit` wrapper against the consumer tsconfig |
| `src/audit-snapshot.mjs` | Snapshot writer + trend reader; writes `.fuselage-craft/audit/<ISO>.json` + `latest.json` |
| `src/ignore-filter.mjs` | Parses `.fuselage-craft/ignore.md`; filters lint findings by `(rule, pathGlob, line?)` signature |
| `bin/` | `fuselage-resolve`, `fuselage-gate` CLIs |
| `docs/` | Engine reference — `cli.md`, `eslint-plugin.md` |
| `test/`, `fixtures/consumer/` | Rule suites + a real Fuselage-consuming fixture |

## Smoke tests

```sh
node test/run-tests.mjs                                   # rule suites (must be green)
cd fixtures/consumer && node ../../bin/fuselage-resolve.mjs all              # resolver vs real Fuselage
cd fixtures/consumer && node ../../bin/fuselage-resolve.mjs check-companions # companion imports vs installed exports
cd fixtures/consumer && node ../../bin/fuselage-gate.mjs 'src/good.tsx'     # PASS
cd fixtures/consumer && node ../../bin/fuselage-gate.mjs 'src/bad.tsx'      # FAIL (gate catches drift)
cd fixtures/consumer && node ../../bin/fuselage-gate.mjs 'src/bad.tsx' --snapshot   # FAIL + writes .fuselage-craft/audit/<iso>.json
node ../../src/audit-snapshot.mjs latest --cwd .                                    # reads latest snapshot
```

<!-- gitnexus:start -->
# GitNexus — Code Intelligence

This project is indexed by GitNexus as **fuselage-craft** (999 symbols, 1978 relationships, 34 execution flows).

> Index stale? Run `node .gitnexus/run.cjs analyze --index-only` from the project root — it auto-selects an available runner. No `.gitnexus/run.cjs` yet? Bootstrap with `npx`, `bunx`, or `pnpm dlx` — e.g. `bunx gitnexus@latest analyze` (npm 11 npx crash; #1939).

## Always Do

- **MUST run impact before editing.** Use `impact({target: "symbolName", direction: "upstream"})` or `node .gitnexus/run.cjs impact "symbolName" --direction upstream --repo .`; report callers, processes, and risk. Never substitute grep for graph analysis.
- **MUST analyze graph changes before committing.** Use `detect_changes({scope: "all"})` (MCP) or `node .gitnexus/run.cjs detect-changes --scope all --repo .` (CLI fallback). `partial: true` or `truncated: true` is not a clean check — a zero means unseen, not unaffected; re-run it. For regression review: `detect_changes({scope: "compare", base_ref: "main"})` or `node .gitnexus/run.cjs detect-changes --scope compare --base-ref "main" --repo .`.
- MUST warn on HIGH/CRITICAL `risk` pre-edit; never use `riskSharedAxes` to waive a HIGH/CRITICAL `risk` warning. Compare File/symbol: MCP File omits axes; Graph-RAG expands File.
- **MUST treat `risk: UNKNOWN` as unresolved, not as low.** An empty caller set is not evidence the symbol is unused — it can also mean the callers are not resolvable by the index (plain-object property access, dynamic dispatch, cross-language calls). `impact` pairs `UNKNOWN` with a `riskNote` saying so. Confirm with a text search before treating the symbol as safe to change or delete; do not proceed on the strength of a zero.
- **MUST use `query({search_query: "concept"})` for concepts/flows, `context({name: "symbolName"})` for a named symbol, or `impact` for blast radius, on read-only callers, dependencies, imports, or execution flow.** Graph first; text search only for empty/`UNKNOWN`/literals.
- For security review, `explain({target: "fileOrSymbol"})` lists taint findings (source→sink flows; needs `analyze --pdg`).

## Never Do

- NEVER edit a function, class, or method before MCP/CLI impact analysis.
- NEVER ignore HIGH or CRITICAL risk warnings from impact analysis, and never read `UNKNOWN` as an all-clear — it means the walk could not answer, which is the one verdict that requires confirming by other means.
- NEVER rename symbols with find-and-replace — use `rename` which understands the call graph.
- NEVER commit before MCP/CLI graph change analysis.

## Resources

| Resource | Use for |
| --- | --- |
| `gitnexus://repo/fuselage-craft/context` | Codebase overview, check index freshness |
| `gitnexus://repo/fuselage-craft/clusters` | All functional areas |
| `gitnexus://repo/fuselage-craft/processes` | All execution flows |
| `gitnexus://repo/fuselage-craft/process/{name}` | Step-by-step execution trace |

## CLI

| Task | Read this skill file |
| --- | --- |
| Understand architecture / "How does X work?" | `.claude/skills/gitnexus-exploring/SKILL.md` |
| Blast radius / "What breaks if I change X?" | `.claude/skills/gitnexus-impact-analysis/SKILL.md` |
| Trace bugs / "Why is X failing?" | `.claude/skills/gitnexus-debugging/SKILL.md` |
| Rename / extract / split / refactor | `.claude/skills/gitnexus-refactoring/SKILL.md` |
| Tools, resources, schema reference | `.claude/skills/gitnexus-guide/SKILL.md` |
| Index, status, clean, wiki CLI commands | `.claude/skills/gitnexus-cli/SKILL.md` |

<!-- gitnexus:end -->

# CLI reference

The engine behind the [fuselage-craft skill](../README.md): two bins plus a standalone type
checker. The skill shells out to these, but they also stand alone for CI, pre-commit, and
non-agent workflows.

Install the engine in your product repo (`npm i -D github:jeanfbrito/fuselage-craft`) or link a
clone globally (`npm link`). `eslint`, `typescript`, and `typescript-eslint` are peer
dependencies — the engine uses your project's copies.

Run the bins from your product repo root so the resolver can walk up to find
`@rocket.chat/fuselage` in your `node_modules`.

## `fuselage-resolve [category]`

Reads the current token / component / hook / fontScale vocabulary live from the installed
`@rocket.chat/fuselage*` packages via TypeScript type introspection. Holds zero hardcoded
Fuselage vocabulary.

```sh
fuselage-resolve all          # every category (components, tokens, hooks, forms, inputs...)
fuselage-resolve semantic     # color tokens grouped by prop (color=, backgroundColor=, borderColor=)
fuselage-resolve theme-colors # semantic token names resolved to their light/dark hex values
fuselage-resolve components
fuselage-resolve inputs
fuselage-resolve spacing      # spacing scale (x4, x8, …) when fuselage-tokens ships dist/spacing.json
fuselage-resolve radius       # border-radius names when fuselage-tokens ships dist/border.json
fuselage-resolve zindex       # stacking layer names, lowest first, when fuselage-tokens ships dist/zIndex.json (>=0.37)
fuselage-resolve deprecated   # deprecated exports and deprecated component props, with replacements
```

Token data is read from `@rocket.chat/fuselage-tokens`: root `*.mjs` / `*.js` files before
0.34, `dist/*.json` from 0.34 on. `spacing`, `radius` and `zindex` return status `rule` (a text
description, the type gate is authoritative) when the installed tokens ship no data file for
them.

### `theme-colors`

Resolves each `semantic` category token name to the actual per-theme value it renders as,
read from `@rocket.chat/fuselage-tokens/dist/*.json` — the same theme data the runtime's
`PaletteStyleTag` injects from. `semantic` proves a token name exists; `theme-colors` proves
what it's worth in each theme, which is what catches a pale badge-background token being
mistaken for a solid status-dot color (see
[`adapters/claude-code/reference/semantics.md`](../adapters/claude-code/reference/semantics.md)).

```sh
fuselage-resolve theme-colors --json
```

Output shape: `{ name, groupName, light, dark }` per resolved token (`name` matches the full
name the `semantic` category reports for that group — bare for `surface`/`text`/`stroke`,
prefixed for `status`/`statusColor`/`badge`/`shadow`). A token with no static per-theme value
(e.g. `surface`'s `transparent`) is omitted rather than faked. This is a separate category from
`semantic` — `semantic`'s array shape stays exactly as-is because `valid-color-token` validates
token NAMES against it; theme value data lives only under `theme-colors`.

The same source files also carry a `high-contrast` theme; this category resolves only
`light`/`dark` by design (matching the two themes product code is asked to reason about) —
`high-contrast` values are fully resolvable from the same JSON if a future category needs them.

A category that can't be resolved reports `unavailable` rather than guessing — the type gate
still enforces correctness, so the failure mode is safe.

Pass multiple category names to resolve several in one run — each section prints in the given
order (with `--json`, one object keyed by category name):

```sh
fuselage-resolve semantic components hooks
```

## `fuselage-resolve check-companions`

Reconciles the installed `@rocket.chat/fuselage`'s companion imports against the installed
companions' exported symbols. Specifically: it reads what fuselage's own source imports from
each companion package (`@rocket.chat/fuselage-hooks`, `@rocket.chat/css-in-js`,
`@rocket.chat/icons`, `@rocket.chat/fuselage-tokens`, etc.), and verifies those symbols are
present in the companion's installed `.d.ts`. Any symbol fuselage imports but the companion
does not export is reported as a missing symbol and the command exits nonzero.

It also checks every companion **module file** fuselage loads by subpath (for example
`@rocket.chat/fuselage-tokens/dist/spacing.json`). It resolves each one from fuselage's own
directory; when the companion is installed but the file is not, the file is reported as a
missing symbol (`… does not export 'dist/spacing.json'`). This is how a fuselage release paired
with a fuselage-tokens release that lacks a data file shows up (see
[KNOWN_ISSUES.md](KNOWN_ISSUES.md)). A companion that is not installed at all is skipped, not
reported.

This matters because consumers compile with `skipLibCheck`, so companion type files are not
checked during `tsc --noEmit` — a stale companion can export nothing of what fuselage calls and
the type gate stays green right up until runtime crashes. `check-companions` catches the
statically-visible cases before the app runs.

Note: declared versions alone do not select compatible companions. Before 1.0, fuselage
declares its `fuselage-hooks` / `icons` peers as `"*"` (wildcard), which encodes no version
contract; from 1.0 it pins them exactly. Its `fuselage-tokens` / `css-in-js` / `memo`
dependencies are ranges, and a range can resolve to a release that lacks a file fuselage loads.
Co-bump companions to releases published contemporaneously with the target fuselage version,
then let this command confirm the result.

```sh
fuselage-resolve check-companions
```

Exits zero when all companion symbols resolve. Exits nonzero and reports the missing symbols
and their source companions when any symbol is absent.

## `fuselage-resolve diff <old.json> <new.json>`

Diffs two `fuselage-resolve --json` snapshots to surface what Fuselage vocabulary
disappeared or appeared between versions — the breaking-change surface for an upgrade.

Typical workflow:

```sh
# 1. Capture before upgrading
fuselage-resolve all --json > before.json

# 2. Bump @rocket.chat/fuselage in package.json, then:
npm install

# 3. Capture after
fuselage-resolve all --json > after.json

# 4. See what changed
fuselage-resolve diff before.json after.json
```

The output groups changes by category (components, tokens, hooks, …):

```
═══ fuselage-craft vocab diff ════════════════════════
old: 0.31.0  →  new: 0.32.0
──────────────────────────────────────────────────────
components:
  removed:  Tile
  added:    Chip
semantic:
  (no change)
skipped (not comparable): spacing (old rule, new rule), radius (old rule, new rule)
```

Add `--json` after the paths to get a machine-readable object instead of human output.
Categories that were not resolvable on either side are reported as `skipped` (not
counted as changes) so noise from unavailable introspection paths does not pollute the
diff.

## `fuselage-gate [globs]`

Runs three checks in sequence: **lint rules**, **`tsc --noEmit`** against your installed
Fuselage types, and **companion reconciliation** (`fuselage-resolve check-companions`). Exits
nonzero if lint errors > 0, tsc fails, OR a companion symbol is missing. All three must pass
for the gate to report clean.

```sh
fuselage-gate 'src/**/*.tsx'
fuselage-gate 'src/**/*.{ts,tsx}' 'app/**/*.tsx'
```

The gate injects the live palette into the `valid-color-token` rule (which is otherwise a
no-op), so running the rules via `fuselage-gate` is stricter than a plain ESLint run. See
[docs/eslint-plugin.md](eslint-plugin.md) for the rule set.

## Type gate

`src/typecheck.mjs` spawns `tsc --noEmit` against your `tsconfig.json`, so TypeScript validates
every `color=`, `fontScale=`, `elevation=` prop against the installed Fuselage declarations —
wrong prop names and invalid token values become compile errors automatically.

```sh
node /path/to/fuselage-craft/src/typecheck.mjs
node /path/to/fuselage-craft/src/typecheck.mjs -p tsconfig.app.json
```

**Prop forms:** Box `color=` takes the text token **without** the `font-` prefix
(`color='default'`, `'hint'`, `'danger'`); `borderColor=` prepends `stroke-`;
`backgroundColor=` prepends `surface-` but also accepts the full `surface-*` name. The `bg=`
alias of `backgroundColor=` exists only before Fuselage 0.83 (the rule still checks it there).
The resolver lists canonical names (e.g. `font-default`); the `valid-color-token` rule enforces
the correct prop form.

## Running from source

Without a linked install, call the bins by path:

```sh
node /path/to/fuselage-craft/bin/fuselage-resolve.mjs all
node /path/to/fuselage-craft/bin/fuselage-gate.mjs 'src/**/*.tsx'
```

## In CI / pre-commit

`fuselage-gate` is the whole check — add it as a step or hook:

```sh
# package.json script
"scripts": { "gate": "fuselage-gate 'src/**/*.{ts,tsx}'" }
```

It exits nonzero on any lint error or type error, so it fails the job without extra wiring.

## Snapshots

Write a timestamped snapshot of the gate's raw findings (lint, type, companions) to `.fuselage-craft/audit/` for historical tracking and trend analysis.

```sh
fuselage-gate 'src/**/*.tsx' --snapshot
# or
FUSELAGE_CRAFT_SNAPSHOT=1 fuselage-gate 'src/**/*.tsx'
```

Output directory: `.fuselage-craft/audit/`

Files written:

- `<ISO>.json` — immutable timestamped snapshot (e.g. `2026-05-28T14:32:10Z.json`), kept indefinitely
- `latest.json` — copy of the most recent snapshot, overwritten on each run

### Snapshot schema (v1)

```json
{
  "version": 1,
  "timestamp": "2026-05-28T14:32:10Z",
  "fuselageVersion": "0.32.0",
  "lintRulesCount": {
    "fuselage-craft-gate/no-raw-color": 3,
    "fuselage-craft-gate/prefer-button": 1
  },
  "findings": [
    {
      "rule": "fuselage-craft-gate/no-raw-color",
      "file": "src/legacy/old-banner.tsx",
      "line": 42,
      "column": 8,
      "messageId": "literal-hex",
      "severity": "error"
    }
  ],
  "typecheck": {
    "errorCount": 0,
    "files": []
  },
  "companions": {
    "missing": []
  },
  "totals": {
    "errors": 3,
    "warnings": 1,
    "filesScanned": 12
  }
}
```

**Field reference:**

- `version` — schema version (frozen to v1)
- `timestamp` — ISO 8601 run timestamp
- `fuselageVersion` — installed `@rocket.chat/fuselage` package version
- `lintRulesCount` — count of findings per rule ID
- `findings` — full ESLint message details (rule, file, line, column, messageId, severity)
- `typecheck` — TypeScript `tsc --noEmit` result (errorCount, files with errors)
- `companions` — companion reconciliation result (missing symbols)
- `totals` — aggregate error/warning/file counts (pre-ignore filter)

**Important:** snapshots store the **raw result** before the `--no-ignore` suppression filter is applied. This preserves ground truth for historical analysis.

### Inspecting snapshots — `fuselage-snapshot`

`fuselage-snapshot` is the CLI entry point for `src/audit-snapshot.mjs` (snapshot reads/writes)
plus ignore-file inspection.

```sh
fuselage-snapshot latest [--kind audit|critique] [--slug <slug>] [--cwd <dir>]
fuselage-snapshot trend [N] [--kind audit|critique] [--slug <slug>] [--cwd <dir>]
fuselage-snapshot write [--input <path>] [--kind audit|critique] [--slug <slug>] [--cwd <dir>]
fuselage-snapshot ignore [--kind audit|critique] [--cwd <dir>]
```

- `latest` — print the most recent snapshot (`latest.json`)
- `trend [N]` — print the last N snapshots (default 5), newest first
- `write` — read a gate result from `--input <path>` (or stdin) and persist a new snapshot
- `ignore` — print the parsed `.fuselage-craft/ignore.md` entries (kind=audit, default) or
  `.fuselage-craft/critique-ignore.md` entries (kind=critique), including any warnings for
  entries missing a required `reason`. `ignore` never takes `--slug` — both ignore files are
  single project-root files, not slug-scoped.
- `--kind critique` requires `--slug <slug>` for `latest`/`trend`/`write` (per the snapshot
  storage layout under `.fuselage-craft/critique/<slug>/`)
- `--cwd <dir>` — defaults to `process.cwd()`

Running from source without a linked install:

```sh
node /path/to/fuselage-craft/bin/fuselage-snapshot.mjs latest
node /path/to/fuselage-craft/bin/fuselage-snapshot.mjs trend 5
```

## Suppression

Suppress individual findings or file globs without modifying code. Create `.fuselage-craft/ignore.md` in your project root.

```sh
fuselage-gate 'src/**/*.tsx'              # respect ignore.md by default
fuselage-gate 'src/**/*.tsx' --no-ignore  # skip ignore.md, report all findings
```

### Ignore file format

```markdown
# .fuselage-craft/ignore.md

## fuselage-craft-gate/no-raw-color

- path: src/legacy/old-banner.tsx
  line: 42
  reason: pinned surface until v25 upgrade

## fuselage-craft-gate/prefer-button

- path: src/legacy/\*.tsx
  reason: full legacy folder; tracked by ticket FOO-123
```

**Rules:**

- Section header `## <rule-id>` — one rule per section (e.g. `fuselage-craft-gate/no-raw-color`)
- `path` — file or glob pattern (`*` matches any single path segment, `**` matches any depth including `/`)
- `line` — optional line number; if omitted, matches any line in the file
- `reason` — required; explains why the finding is suppressed. Missing reason → entry skipped + warning to stderr

**Example patterns:**

- `src/legacy/old-banner.tsx` — exact file match
- `src/legacy/*.tsx` — all `.tsx` files in `src/legacy/` (single depth)
- `src/legacy/**/*.tsx` — all `.tsx` files in `src/legacy/` and subdirectories
- `**/*.deprecated.tsx` — all `.deprecated.tsx` files anywhere

When suppressions apply, the gate logs:

```
[ignore] suppressed 5 finding(s) via .fuselage-craft/ignore.md
```

Exit code reflects **effective** findings (post-filter). Snapshot always stores **raw** findings (pre-filter) for audit trail.

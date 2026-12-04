# Upgrade (Fix)

Bump `@rocket.chat/fuselage` to a target version by walking the version ladder with adaptive
stride, using the type gate as the breaking-change detector and the resolver vocab diff as the
rename oracle, committing a green checkpoint per hop.

## Inherit first

- Setup per SKILL.md has run: version pinned, vocabulary resolved live from the installed package — never memory.

## Core insight

The type gate (`fuselage-gate`) run against a *bumped* install turns every removed or renamed
component, prop, or token the project uses into a compile error with `file:line` — that is the
work list, produced for free from the real package, not from a stored migration map. The resolver
vocab diff (`fuselage-resolve diff before.json after.json`) names what disappeared and what
appeared in the same hop, narrowing the rename search. No migration map is stored anywhere in
this skill. Prime directive: reference, never replicate.

## Preconditions

Before bumping anything:

1. **Baseline must be green.** Run `fuselage-gate 'src/**/*.{ts,tsx}'` on the current installed
   version. If it fails, STOP — fix the baseline first. Errors after a bump cannot be attributed
   to the bump if the baseline was already broken.
2. **Record current version.** Note the exact `@rocket.chat/fuselage` version from `package.json`
   (or lockfile). This is the ladder's start point.
3. **Clean working tree.** Confirm `git status` shows no uncommitted changes. Every hop commits
   a checkpoint; a dirty tree makes rollback ambiguous.

## Target and version ladder

```sh
npm view @rocket.chat/fuselage versions --json
```

Filter the result to stable releases: exclude any entry containing `-rc`, `-next`, `-alpha`,
`-beta`, or any other prerelease tag. From the filtered list, find the slice from current to
target (inclusive). These are the MINOR versions that define the ladder steps. In the `0.x`
line, minors carry breaking changes; patches within a minor are safe to skip.

Note: Fuselage packages are NOT co-versioned. `@rocket.chat/fuselage-hooks`,
`@rocket.chat/fuselage-tokens`, `@rocket.chat/css-in-js`, `@rocket.chat/icons`,
`@rocket.chat/fuselage-toastbar`, and any other installed `@rocket.chat/fuselage*` or companion
packages have independent version lines.

**Do NOT trust declared ranges alone to pick companion versions.** Before 1.0, Fuselage
declares its `fuselage-hooks` and `icons` peers as `"*"` — a wildcard that encodes no version
contract. From 1.0 it pins those peers to exact versions. Use them. `fuselage-tokens`,
`css-in-js` and `memo` are regular dependencies with ranges, and a range can still resolve to a
release that lacks a file the bundle loads: `fuselage@1.0.0` declares `fuselage-tokens@^0.36.0`,
which resolves to a release without `dist/spacing.json`. `check-companions` (step 2a) is the
check. The declared range is only the starting point.

Instead, **co-bump all companions alongside core fuselage**: for each hop, set every companion
to the version published contemporaneously with the target fuselage release (i.e. the latest
stable of each companion at the time that fuselage version was released), or to the current
latest stable if no contemporaneous pinning is available. Latest stable is the default, and
step 2a checks it.

## Adaptive stride loop

The loop runs until the ladder's target is reached. Start with an aggressive stride (several
minors). Each iteration:

### 1. Snapshot vocabulary before the bump

```sh
fuselage-resolve all --json > before.json
```

### 2. Bump

Update `@rocket.chat/fuselage` in `package.json` to `current + stride`. Co-bump all companion
packages (`@rocket.chat/fuselage-hooks`, `@rocket.chat/css-in-js`, `@rocket.chat/icons`,
`@rocket.chat/fuselage-tokens`, `@rocket.chat/fuselage-toastbar`, and any other
`@rocket.chat/fuselage*` / companion in the project's dependencies) to versions published
contemporaneously with the target, or to their current latest stable. From 1.0, match the
exact `fuselage-hooks` / `icons` versions that fuselage's `peerDependencies` name. Before 1.0,
those peers are `"*"` and carry no version contract. Treat npm/yarn peer-dependency install
warnings as signal, not noise — they can indicate a genuine companion mismatch.

```sh
npm install
```

If `npm install` exits with a peer-dependency conflict that cannot be resolved cleanly, treat
this the same as an error storm (see step 5 below): roll back and halve the stride.

### 2a. Check companion symbol compatibility

```sh
fuselage-resolve check-companions
```

This reconciles the installed fuselage's companion imports against the installed companions'
exports, and checks that every companion module file fuselage loads by subpath (for example
`@rocket.chat/fuselage-tokens/dist/spacing.json`) exists. If it reports anything missing,
**this hop is BLOCKED**: bump the named companion(s) to a version that exports the symbol or
ships the file, reinstall, and re-run `check-companions` until it exits zero before proceeding.
A missing companion symbol or file causes a load-time or runtime crash that the type gate cannot
see because consumers run with `skipLibCheck`.

If no stable companion release has the file, pin the companion with a package-manager override
to the release fuselage was built with: the companion prerelease from the same build. To find it,
compare `npm view @rocket.chat/<pkg>@<version> gitHead repository.url`. Record the override and its
removal condition in the commit message. The fuselage 1.0.0 case and its override are in the
toolkit's `docs/KNOWN_ISSUES.md`.

### 3. Snapshot vocabulary after the bump and diff

```sh
fuselage-resolve all --json > after.json
fuselage-resolve diff before.json after.json
```

The diff output lists vocabulary items that were removed and items that were added in this hop.
Keep it — it is the rename oracle for step 4.

### 4. Run the gate

```sh
fuselage-gate 'src/**/*.{ts,tsx}'
```

Capture full output. Every type error and lint error is a broken site caused by this hop.
Every `no-stale-version-workaround` warning is a workaround comment that names a version this
hop reached: do what the comment says for that version, or delete the workaround, in this hop.
The hop's other checks stay green while such code works against the new version (an image
viewer kept its arrows swapped after an icons 0.53 hop).

### 5. Branch on error volume

**Tractable (small, understandable errors):** Fix them using the fix-knowledge priority order
(below). Re-run `fuselage-gate` after each fix pass and iterate until the gate exits zero. Then
commit a checkpoint:

```sh
git add package.json package-lock.json <files this hop's fix pass actually modified>
git commit -m "chore(deps): fuselage <from>→<to> + migrate breaking changes"
```

Stage exactly the paths this hop touched — list them from the hop's own fix log, never assume
a directory wholesale (e.g. `src`).

Keep or grow the stride for the next iteration.

**Error storm / install conflict / unintelligible:** Roll back to the last checkpoint:

```sh
git restore package.json package-lock.json
git restore <the source files this hop's fix pass modified, from its own fix log>
npm install
```

Never use `git reset --hard` — it can destroy uncommitted work outside this hop. If nothing has
been committed yet for this hop, `git restore` on the exact modified files is still the correct,
scoped rollback.

Halve the stride. Retry from step 1. Reduce to a stride of one (single minor) when the errors
remain dense — this is expected in regions of high churn.

### Termination

Loop until the current version equals the target. The final state: all hops committed as
checkpoints, `fuselage-gate` green on the target version.

## Fix-knowledge priority

Apply in this order when resolving errors from a hop. Every fix must itself pass the gate — no
raw hex, no literal px, no styled div, no bare input outside Field. The gate enforces this
automatically on re-run.

1. **Resolver vocab diff first.** A name that appears in the "removed" list paired with a name in
   the "added" list with an overlapping role is a rename candidate. Confirm the shape against the
   new type before applying (the new Fuselage type is the authority, not the diff alone).

2. **Changelog / changeset BREAKING prose.** Find where the hop's release was built, then read
   its changelog at that commit:

   ```sh
   npm view @rocket.chat/<pkg>@<version> repository.url repository.directory gitHead
   # → https://raw.githubusercontent.com/<owner>/<repo>/<gitHead>/<directory>/CHANGELOG.md
   ```

   `fuselage`, `fuselage-forms` and `fuselage-hooks` moved from RocketChat/fuselage into the
   RocketChat/Rocket.Chat monorepo (fuselage after 0.96.0); the old repo's changelog stops at
   the move. Read the entries covering the hop's version range. BREAKING sections state the intended
   migration. Read the "Breaking for npm consumers" prose even when the type gate passes: some
   breaks change only runtime behavior. For example, from fuselage 2.0 a consumer class such as
   `is-hovered` or `disabled` no longer forces a component's visual state, and a direct child of
   `AnimatedVisibility` must forward `className` and `onAnimationEnd`. Search the code for each
   such pattern.

   From 2.0 on, Fuselage rewrites its components on Tamagui, a few per minor release. A
   migrated component stops accepting `style`. The type gate reports it: move the value to a
   `className` or to the container. `onClick` becomes a `@deprecated` alias of `onPress`. The
   lint gate warns (`no-deprecated-fuselage-prop`) when the installed types mark it. Each release lists the affected components under "Breaking for npm
   consumers". There is no official codemod — apply the migration manually based on what the prose
   describes.

3. **Type-driven fix.** When the diff and changelog are ambiguous, the new Fuselage type
   declaration is the ground truth. The expected prop name, its union, its required shape — satisfy
   it. Read the installed `.d.ts`; do not guess.

4. **`@deprecated` hint, if present.** Fuselage 0.78 stripped JSDoc from its shipped `.d.ts`;
   1.0 keeps it, on exports and on props (the boolean `Button` / `IconButton` / `Menu` variants
   name `variant=` / `size=` as the replacement). Deprecated props still typecheck; the lint gate warns on
   them (`no-deprecated-fuselage-prop`) with the replacement the tag names. Apply it. Never rely
   on the tag as the primary migration oracle for removals; the type gate is.

5. **Styling-prop errors on ≥1.0 are not renames.** A type error for `margin*`, `width`,
   `color`, `fontScale` or another Box styling prop on a non-`Box` component means the prop
   moved to the layout, not to a new name. Move it to a wrapping `Box` / `Stack` (spacing between
   siblings becomes the container's `gap`), or use a variation the component now declares (read
   its props type). A `className` built with `css` goes through `useStyle`.

## What the gate cannot catch

Be explicit and honest here. The type gate turns GREEN and lint passes GREEN when:

- A token keeps its name but its meaning or rendered value changes between versions.
- A component keeps its prop but its default value or render behavior changes.
- A visual composition that was correct at the old version looks wrong at the new one.

- **Cross-package runtime symbols.** Fuselage's own source code calls exports from companion
  packages (`@rocket.chat/fuselage-hooks`, `@rocket.chat/css-in-js`, etc.). If the installed companion
  is older than fuselage expects, a symbol fuselage calls may be missing — causing a runtime
  crash. The type gate is blind to this because consumers compile with `skipLibCheck`, so
  companion `.d.ts` files are not checked. `fuselage-resolve check-companions` catches the
  statically-visible cases (symbols resolvable from `.d.ts`), but runtime-only imports not
  reflected in type declarations can still slip through. **A runtime launch is mandatory** — no
  static analysis substitutes for it.

These are **behavioral breaks** that require human review. For each hop, extract the
changelog's BREAKING and behavioral-change notes into a checklist and hand it to the user:

```
Behavioral review checklist — hop <from>→<to>
[ ] <note from changelog about changed default / behavior / visual shift>
[ ] <...>
```

Recommend a visual check (Storybook, screenshot diffing, or manual review of affected
surfaces) for hops with behavioral notes. Do not claim the gate covers behavior.

## Done criteria

The upgrade is complete when:

- `fuselage-gate 'src/**/*.{ts,tsx}'` exits zero on the target version (type + lint + companion
  reconciliation clean).
- `fuselage-resolve check-companions` exits zero on the target install.
- Every hop from start to target exists as a `git commit` checkpoint in the branch history.
- The behavioral-flag checklist covering all changelog BREAKING and behavioral notes across
  the full hop range has been handed to the user for review.
- **The app has been launched (or the affected components mounted) and confirmed crash-free at
  runtime.** The type gate and `check-companions` prove static correctness; they cannot prove
  that fuselage's internal runtime calls into companions all resolve at execution time. A green
  gate is necessary, not sufficient. Only running the app provides that proof.

## Output

Per hop: the resolver diff (removed / added vocabulary), the `check-companions` result (missing
symbols or "clean"), the gate result (error count or "clean"), and the git checkpoint commit.
At completion: the full behavioral-flag checklist for the user, plus confirmation that a runtime
launch completed without crash.

## Close with the gate

Run `fuselage-gate [globs]` on the target version and confirm exit zero before declaring the
upgrade done. If it exits nonzero, the ladder is not finished — continue the loop.

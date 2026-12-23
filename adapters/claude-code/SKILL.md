---
name: fuselage-craft
description: >-
  Design and refine UI in products that CONSUME @rocket.chat/fuselage. Use when working
  on a downstream app's components, screens, forms, dashboards, settings, onboarding, or
  empty states and you want the result to stay on the Fuselage design system. Commands:
  audit, migrate, upgrade, polish, harden, critique, clarify, adapt, shape, craft. Every command
  treats the installed Fuselage packages as the single source of truth and never copies a
  Fuselage value. Not for authoring Fuselage itself.
---

# Fuselage Craft

A design-and-refine skill suite for repos that build product UI on top of
`@rocket.chat/fuselage`. It keeps consumer code fluent in, and faithful to, the design
system. It is **not** for authoring Fuselage itself (that work lives in the Fuselage repo
with its own tokens and components).

## Prime directive: reference, never replicate

**Fuselage is the source of truth. This skill holds no copy of it.**

- No extracted manifest, no token snapshot, no hardcoded value in this skill or in the
  code it produces.
- Anything the skill needs about a component, prop, or token, it resolves from the
  **installed package** at use-time. The package is always more current than any copy.
- Correctness comes from pointing at the real thing, not from remembering it.

## Source-of-truth resolution

The target repo depends on Fuselage. Resolve against what is actually installed:

1. **Pin the version.** At session start, read the consumer's `package.json` + lockfile
   for `@rocket.chat/fuselage*`. All reasoning is pinned to THAT version. State it. Three
   releases changed what valid styling code looks like, so place the pinned version against them:
   - **<0.83:** `Box` also accepts short aliases (`bg`, `p`, `m`, `pi`, `mb`, `w`, `h`, …).
     Generate the full names anyway (`backgroundColor`, `padding`, `margin`, `paddingInline`,
     `marginBlock`, `width`, `height`): they work on every version.
   - **≥0.83:** the short aliases are gone. Only full names typecheck.
   - **≥1.0:** only `Box` (plus the `Flex*`, `Margins` and `Scrollable` wrappers) takes Box
     styling props. Every other component takes its DOM/ARIA attributes plus the variations it
     declares (`Button` `variant=` / `size=`, `Tile` `flush`, `Divider` `flush`, …), a string-only
     `className`, and no free `is`.
   - **≥2.0:** `Stack` takes a closed `is` (`section`, `ul`, `li`, `form`, `fieldset`, `span`), so
     a list, a form or a fieldset needs no `Box` wrapper. `Modal` renders its own `<form>`: pass
     `onSubmit` (and `formId` when a control outside points at it) and make the confirm button
     `type='submit'`. Never wrap `Modal` or its content in a hand-made `<form>`, and inside it
     never use `Stack is='form'`: a form inside a form is invalid HTML. The `onSubmit` handler
     receives no event. Content that brings its own footer uses `ModalContent fill`.
2. **Resolve vocabulary live.** Never recall Fuselage names from memory. Run
   `fuselage-resolve <category>` (or `node <toolkit>/bin/fuselage-resolve.mjs <category>` from source)
   to get the current token / component / hook / fontScale names. Use ONLY what it returns.
   The type gate is the final authority for anything the resolver marks type-only (elevation, radius, spacing).
3. **Resolve live, don't cache.** To confirm a prop, value, component, or token, read it
   from `node_modules/@rocket.chat/fuselage*` (types, token JSON, exports), or the
   workspace package if in-monorepo. Read on demand; never persist a derived copy.
4. **Prefer the type definitions.** The shipped `.d.ts` are the API contract: the Box
   `color=` / `backgroundColor=` / `fontScale=` / `elevation=` unions, each component's
   declared props and variations, the form components, the hooks. A prop marked `@deprecated`
   in the types (for example the boolean `Button` variants on ≥1.0) still typechecks. Use the
   replacement its JSDoc names. Read the types, not your memory.
5. **Prefer stories for idiom.** `*.stories.tsx` show blessed composition. Match them.

## Output contract (every command obeys)

Generated or modified product code must:

- **Carry no literal design values.** No hex, no px spacing, no font-size/weight, no
  `box-shadow`. Use token-name references: `color='default'`, `backgroundColor='surface-tint'`
  (or bare `'tint'`), `padding='x16'`, `fontScale='h3'`, `elevation='2'`, `borderRadius='large'`.
  The value resolves inside Fuselage at runtime via `--rcx-*` custom properties. Important: the
  Box `color=` prop takes the text token WITHOUT the `font-` prefix (pass the BARE semantic
  name like `'default'`, `'hint'`, `'danger'`); `borderColor=` prepends `stroke-`;
  `backgroundColor=` prepends `surface-` but also accepts the full `surface-*` name. Resolve
  live names with `fuselage-resolve semantic`, and the spacing and radius scales with
  `fuselage-resolve spacing` / `radius`. `fuselage-resolve zindex` lists the named stacking
  layers (fuselage-tokens ≥0.37). Box `zIndex` does not take them, so read the layer from the
  tokens package instead of inventing a number.
- **Reach for the component first.** Fuselage component → then `Box` with semantic props
  → never raw styled DOM. Never hand-roll a Button, Modal, input label, or error that
  Fuselage ships (`<Button variant='primary'>`, not a styled `<button>`). Before 0.85, the
  variant is the boolean `<Button primary>`; 1.x deprecates it, and 2.0 removes it.
- **Style only `Box`. Compose everything else.** To space, size or color another component,
  place it in a `Box` (or, on ≥1.0, a `Stack`) and let the container's `gap` lay it out, or
  use a variation the component declares. Set text with `Text` (≥1.0) or a `Box` with
  `fontScale=`. A `css` style becomes a class through `useStyle` (≥1.0), because `className`
  takes strings only. Older versions accept styling props on components, but this
  composition is still the idiom and survives the upgrade. `Text` ignores a surrounding
  `Margins`, which reaches `Box` only: space text with its container's `gap`.
- **Screens compose named containers.** `Box` and `Stack` build containers; a screen uses
  the containers. A raw `Box` or `Stack` in a screen means a container is missing. Make it,
  named for its role (`SettingsSection`, `EmptyState`), not its shape (`FlexRow`,
  `Wrapper`). Keep it next to the screen (for example in a `layout/` folder) and move it to
  shared code when a second feature needs it. A container that only renames `Stack` with
  fixed props is not a container.
- **A component sets no outer spacing.** The container decides where a component sits:
  margin, width and flex behavior belong to the container, usually as its `Stack` `gap`. A
  wrapper that only adds a margin or a padding is not a container. Surfaces such as
  `ModalContent` already have their own padding. A component that needs room for what it
  draws (a focus ring, a badge) makes that room inside its own box.
- **Use the a11y wrappers.** Inputs go inside `Field` / `FieldLabel` / `FieldRow` /
  `FieldError` (`@rocket.chat/fuselage-forms`), and a form's fields inside `FieldGroup`. Never
  hand-wire a label to an input. Link the parts by id: `FieldLabel htmlFor`, and the input's
  `aria-describedby` naming the `FieldHint` and `FieldError` ids.
- **Drive responsiveness with hooks.** `useBreakpoints`, `useMediaQuery`,
  `usePrefersReducedMotion`, `usePosition` from `@rocket.chat/fuselage-hooks`. Not literal
  media queries, not hardcoded breakpoint px.
- **Theme through tokens.** Code must resolve across light / high-contrast / dark with no
  change, because it references semantic names. Hard-coding a value breaks theming and is
  therefore wrong.

## The gate (how "done" is proven)

Conformance against Fuselage is largely OBJECTIVE. Two gates, both run against the
installed package, not a copy:

- **Type gate (authoritative).** Emitted JSX must typecheck against the installed Fuselage
  types (`tsc` / LSP). `fontScale='h9'`, a removed alias such as `p='x16'` (≥0.83), `margin=`
  on a `Button` (≥1.0), a nonexistent component: all become type errors. Drift is impossible
  if it typechecks.
- **Lint gate.** What types can't see: `no raw hex`, `no literal px spacing`,
  `prefer <Box> over styled <div>`, `require Field wrapper around inputs`,
  `no color-only state`. An ESLint rule pack (extends the repo's existing eslint +
  jsx-a11y) carries this.

A change is not done until both pass. Report the version checked, the gate results, and
any drift found.

**Important:** A green gate is NECESSARY, NOT SUFFICIENT. It validates that symbols exist and
that no literal values were used, but it cannot prove the _preferred_, non-deprecated component
was chosen. For component-choice and deprecation questions, consult the installed Fuselage's
**Storybook and docs** as the source of truth, and run `fuselage-resolve deprecated` (lists
deprecated exports and deprecated component props with their replacements). The lint gate
warns on both (`no-deprecated-fuselage-export`, `no-deprecated-fuselage-prop`). It also
warns on a workaround comment that names a Fuselage version already installed
(`no-stale-version-workaround`): act on it in the same change.

The **companion gate** runs with them: it checks that the installed `fuselage-hooks`,
`fuselage-tokens` and other companions export every symbol and data file the installed
Fuselage loads. A failure there means the app will not start, even with green types.

## Laws (the bans)

| Forbidden                                                                                   | Use instead                                                             |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Literal hex / rgb in product code                                                           | `color=` / `backgroundColor=` semantic token name                       |
| Literal px spacing / margin / padding                                                       | `padding` / `margin` / `paddingInline` / `marginBlock` / `gap` on the `x*` scale |
| Short styling aliases (`bg`, `p`, `m`, `pi`, `mb`, `w`, `h`, …) _(type gate, ≥0.83)_        | the full prop name (`backgroundColor`, `padding`, …)                    |
| `font-size` / `font-weight` / `line-height`                                                 | `fontScale=` name                                                       |
| Literal `box-shadow`                                                                        | `elevation=` name                                                       |
| Literal `border-radius` px                                                                  | `borderRadius=` scale name                                              |
| Hand-rolled `<button>` / styled `<div>` button                                              | `<Button variant='primary'\|'secondary'\|'danger'\|...>`                |
| Box styling props, free `is`, or a `css` / array `className` on a non-`Box` component _(type gate, ≥1.0)_ | a `Box` / `Stack` wrapper with `gap` (on ≥2.0 `Stack is='ul'` / `'form'` / …), the component's own variation, `useStyle` for a class |
| Deprecated prop (e.g. boolean `<Button primary>` on 1.x; removed in 2.0, a type error)       | the replacement its `@deprecated` JSDoc names (`variant=`, `size=`)     |
| Hand-wired `<label>` + `<input>`                                                            | `<Field>` + `<FieldLabel>` + `<FieldRow>`                               |
| Literal media query / breakpoint px                                                         | `useBreakpoints` / `useMediaQuery`                                      |
| Raw `Box` / `Stack` / `div` laying out a screen _(warn, audit trend)_                       | a container named for its role, in a `layout/` folder next to the screen|
| Deprecated Fuselage export (e.g. `*Legacy` when the base exists, or marked `@deprecated`)   | the current base component (check the Fuselage Storybook/docs)          |
| Component/prop not in the installed types                                                   | nothing - see "When the system lacks it"                                |
| State conveyed by color alone                                                               | color + weight / icon / text                                            |
| Token that typechecks but is semantically wrong (e.g. `status-background-*` as a solid dot) | consult [`reference/semantics.md`](reference/semantics.md) intent table |

Cross-register bans still apply: no side-stripe borders >1px, no gradient text, no
decorative glassmorphism.

## Anti-drift test

> Would a Fuselage maintainer look at this and say "that is not how you use Fuselage"?

If yes, it failed. Rewrite using the real component/token, resolved from the package.

## When the system lacks something

If the task genuinely needs a component, prop, or token Fuselage does not ship: **do not
hand-roll it in product code.** That is how drift starts. Instead:

1. Stop and surface it as a blocker.
2. Propose the Fuselage extension (new component / token / prop) as the correct fix, to be
   made in the Fuselage repo.
3. Keep consumer code within the system until the extension lands.

If the gap is custom artwork or chrome (progress rings, window-chrome buttons, indicator
glyphs) rather than a missing component/token, the escape hatch is the custom-chrome recipes
in [`reference/semantics.md`](reference/semantics.md#when-fuselage-genuinely-lacks-it-custom-chrome-recipes)
— they keep hand-rolled artwork conformant (token-chain color, theme-proof tracks, motion
policy) rather than opening the door to arbitrary styling.

This skill's job is fluent, drift-free _use_ of the system, never quiet extension of it.

## Commands

When the first argument matches a command below, **load its `reference/<command>.md` and
follow it**; everything after the command name is the target. If the first argument matches
no command, treat the whole argument as a general Fuselage-craft request under the laws
above. Setup (below) runs first either way.

| Command    | Category | What it does                                                                                                                                                                | Reference                                      |
| ---------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `audit`    | Evaluate | Flagship. Run gate with snapshot; score 4 dims by density (0–4 each) → P0–P3 severity; report drift with file:line; trend across last 3 snapshots; judgment pass; no edits. | [reference/audit.md](reference/audit.md)       |
| `migrate`  | Fix      | Convert legacy raw-CSS / hex / hand-rolled UI into Fuselage + token refs; map by role, not value; gate closes                                                               | [reference/migrate.md](reference/migrate.md)   |
| `upgrade`  | Fix      | Hop-by-hop version bump; gate detects breaks; resolver diff maps renames; checkpoint per hop                                                                                | [reference/upgrade.md](reference/upgrade.md)   |
| `polish`   | Refine   | Final pre-ship pass: reads audit snapshot (STOP if missing); drains P0 backlog; re-runs gate + reads trend; code hygiene; visual rhythm.                                    | [reference/polish.md](reference/polish.md)     |
| `harden`   | Refine   | Production-readiness: edge cases, i18n, RTL, logical spacing, input validation, performance resilience, a11y — all through Fuselage; handoff to polish.                     | [reference/harden.md](reference/harden.md)     |
| `critique` | Evaluate | UX heuristic review: hierarchy, cognitive load, IA, affordances, a11y. HIGH/MED/LOW scored findings. Snapshot + suppression + trend. No code, no gate.                      | [reference/critique.md](reference/critique.md) |
| `clarify`  | Fix      | Fix UX copy: labels, button text, errors, helper text, empty states. STOP to confirm audience + mental state; the "never" list is enforced; handoff to polish on green.              | [reference/clarify.md](reference/clarify.md)   |
| `adapt`    | Fix      | Replace literal media queries with `useBreakpoints`/`useMediaQuery`; source-context audit; logical spacing; honors `usePrefersReducedMotion`; handoff to polish.            | [reference/adapt.md](reference/adapt.md)       |
| `shape`    | Build    | Discovery interview (≥1 Q-round, STOP if ambiguous) + Fuselage composition tree + token/state plan. STOP after output — no product code.                                    | [reference/shape.md](reference/shape.md)       |
| `craft`    | Build    | Shape-confirm ≠ code-green (second stop for the token and state plan); build with Fuselage only, because a hand-rolled control drifts from the design system; all states; gate closes; visual loop; user summary.              | [reference/craft.md](reference/craft.md)       |

## Setup (every command, before work)

0. Verify `fuselage-resolve` and `fuselage-gate` are reachable (`npx`, a project devDep, or a
   linked toolkit path). If neither resolves, **HALT** and give the user the install
   instructions from [`adapters/claude-code/README.md`](README.md) ("Add the toolkit as a
   project devDep…"). Never proceed from memory — a degraded run without live resolution
   defeats the skill's purpose.
1. Confirm the repo consumes `@rocket.chat/fuselage`; read installed version(s). If not
   installed, stop — this skill does not apply.
2. Load product intent: `PRODUCT.md` if present (register, users, principles). The token
   contract is NOT a local DESIGN.md with values; it is the installed Fuselage package.
3. Run `fuselage-resolve <relevant category>` (or `node <toolkit>/bin/fuselage-resolve.mjs <category>`)
   for the vocabulary the task touches. Treat its output as current truth. Never guess names.
   The resolver is cwd-anchored — run it from the consumer repo root so it resolves the
   correct installed packages.
4. Resolve the specific components / props / tokens the task touches from the package.
5. Read [`reference/semantics.md`](reference/semantics.md) before any token/color/motion
   decision. The gates prove a token name exists and no literal snuck in — they cannot prove
   the token means what you think it means. `semantics.md` is the semantic layer the gates
   can't enforce: intent-to-token-family mapping, motion policy, component gotchas, and
   custom-chrome recipes.
6. Do the work under the laws above. Close with the gate:
   `fuselage-gate <globs>` (or `node <toolkit>/bin/fuselage-gate.mjs <globs>`).

# Migrate (Fix)

Convert legacy or non-Fuselage UI into Fuselage components and token references. Map by role and intent, never by matching literal values to tokens.

## Inherit first

- Setup per SKILL.md has run: version pinned, vocabulary resolved live from the installed package — never memory.

## Flow

1. **Setup.** Confirm the installed package version. Scope the target: file, directory, or component. Read the SKILL.md law layer in full before touching any code.

2. **Inventory the legacy surface.** Catalogue every violation in scope:
   - styled-components or emotion blocks
   - `style={{}}` inline style objects
   - CSS modules and SCSS files
   - Raw `<button>`, `<input>`, `<select>`, `<label>` elements
   - Hand-rolled label+input field layouts
   - Literal media queries (`@media (max-width: ...)`)
   - Literal hex colors, px dimensions, box-shadow values

3. **Map each finding to Fuselage by role.** Build a mapping table before writing any code:

   | Legacy construct | Fuselage replacement | Mapped by |
   |---|---|---|
   | Raw element | Fuselage component or Box | Role/function |
   | Primary action | `<Button variant='primary'>` (boolean `primary` before 0.85) | It IS the primary action |
   | Destructive action | `<Button variant='danger'>` (boolean `danger` before 0.85) | It IS destructive |
   | Field layout | Field + FieldLabel + FieldRow + FieldError | Form field role |
   | Spacing | `padding=` / `margin=` on a `Box`, or a container's `gap=`, on the x* scale | Layout intent |
   | Text style | `fontScale=` | Typographic role |
   | Color | `color=` bare font name (e.g. `default`, `danger`) / `backgroundColor=` surface name (e.g. `surface-tint` or bare `tint`) / `borderColor=` bare stroke name (e.g. `error`, `light`); resolve live via `resolve.mjs semantic` | Color role, not hex match |
   | Shadow | `elevation=` | Depth role |
   | Media query | `useBreakpoints` or `useMediaQuery` | Responsive intent |

   THE CARDINAL RULE: a legacy `#156FF5` primary button becomes `<Button variant='primary'>` because it IS the primary action, not because some token resolves to that hex. Never reverse-engineer a token from a color value. If the role is ambiguous, STOP and ask the user.

4. **Rewrite incrementally.** One component or block at a time. Preserve all behavior, event handlers, and prop interfaces. Prefer the named Fuselage component; fall back to Box with semantic props; never use raw styled DOM elements.

5. **No Fuselage equivalent.** If a construct has no counterpart in the installed package, STOP. Surface it as a blocker. Propose the Fuselage extension path (authoring lane) rather than hand-rolling a one-off implementation.

6. **Gate.** Run the gate and iterate until both lint and type checks pass.

## Output

Migrated source files plus a migration summary table listing every legacy construct mapped to its Fuselage component or token, annotated with the role that drove the decision.

## Close with the gate

Run `fuselage-gate [globs]` against all modified files. Fix every lint ERROR and every TypeScript error from `tsc --noEmit` — the gate's exit code is the authority. Lint warnings do not fail the gate; do not treat them as blocking. Do not mark migration complete until the gate exits zero.

## Fuselage specifics

Resolve the current vocabulary live: `fuselage-resolve semantic components forms hooks fontscale`. The type gate validates anything type-only. This lane relies on Box for styling, Button for actions (illustrative variants: primary, secondary, danger), Field family for form structure, Callout for messages, and hooks like useBreakpoints for responsive composition.

# harden (Refine)

Production-readiness. Cover edge cases, i18n, RTL, error paths, all through Fuselage. No hand-rolled fallbacks or shortcuts.

## Inherit first

- Setup per SKILL.md has run: version pinned, vocabulary resolved live from the installed package — never memory.

## Flow

1. **Edge cases.** Long text (truncate with `Box` or Typography component wrapping, not hard `max-width`). Zero items (show empty state with `Callout` or well-formed empty placeholder). Many items (pagination or virtualization). Overflow (clip or scroll via logical Box props, never hardcoded values).

2. **Internationalization.** No concatenated strings. Use proper i18n keys. Numbers, dates, currency: use `Intl` or the app's i18n library. No hardcoded locale assumptions. Test with RTL locale (Arabic, Hebrew) to catch right-to-left regressions.

3. **Logical spacing (RTL-safe).** Use `paddingInline` / `paddingInlineStart` / `paddingInlineEnd`, `paddingBlock` / `paddingBlockStart` / `paddingBlockEnd`, and the same `margin*` forms. Never `paddingLeft`, `marginRight`, or literal left/right. On Fuselage ≥1.0 these go on a `Box` (or become a container's `gap`), not on other components. The layout flips automatically in RTL.

4. **Performance resilience.** Event listeners (incl. `window`/`document`) cleaned up in `useEffect` return. Long-running operations (fetch, debounce, intervals) accept `AbortSignal` and abort on unmount. Rapid user input debounced (search field) or throttled (scroll/resize handlers). Optimistic updates have an explicit rollback path on failure. Concurrent submits prevented (button disabled while pending, or idempotent backend keys).

5. **Input validation.** Use Fuselage `<Field>` family's existing validation props (`error`, `state`) for visual signal — do not invent error styling. Validation runs client-side for UX feedback AND server-side for trust. Bound inputs to safe ranges via Fuselage component props (`maxLength`, `step`, `min`, `max` on the underlying control — confirm via `fuselage-resolve forms`). Sanitize before rendering user content (never raw HTML interpolation). Surface validation errors via `<FieldError>` — never inline ad-hoc red text.

6. **Error and disabled paths.** Every input, button, field has an error state (via `FieldError`), a disabled state, and a loading state. Test them. Error messages are specific and actionable.

7. **Failure and empty states.** Network errors, permission denied, no results: show `Callout` or custom empty state. Never silently hide content or show a blank screen.

8. **Accessibility.** Keyboard navigation (Tab, Enter, arrow keys, Escape) works. Focus order is logical. All labels use `FieldLabel` paired with inputs in `Field`, and each input's `aria-describedby` names its `FieldHint` and `FieldError` ids. An `IconButton` has an `aria-label`, and that label also says what its `badge` shows.

   Pick the keyboard model of a list by what the list is (ARIA Authoring Practices), and never write your own arrow-key handler:
   - choices in a popup, opened from a button or filtered by a text field: a combobox, which is Fuselage `Select` (or a filtered select).
   - commands in a popup opened from a button: a menu, which is Fuselage `Menu`.
   - rows that stay on the page: a composite list, where Up/Down move between rows. Use one shared hook for it in the app, not one handler per list.

9. **Themes.** Render in light, dark and high contrast. Mount `PaletteStyleTag` once at the app root: Fuselage writes each color as `var(--rcx-color-<name>, <light value>)`. Without the tag, every theme shows the light colors. Honor `usePrefersReducedMotion` (no auto-play, no flashing, no parallax). Test with a screen reader (even a quick scan).

## Output

Hardening passes make the feature robust. It survives edge cases, works globally, is accessible, and degrades gracefully when things break.

## Close with the gate

Run `fuselage-gate <target>`. Type gate and lint gate must pass. Warnings OK. Done when green.

## Fuselage specifics

Resolve the current vocabulary live: `fuselage-resolve components forms hooks semantic`. The type gate is authoritative. This pass hardens through Field family for a11y, Callout for edge-case messages, hooks like useBreakpoints and usePrefersReducedMotion for responsive and preference-aware behavior, logical spacing, and semantic color tokens.

## Close

When edge cases covered and gate green, suggest `/polish` for state + visual rhythm pass. Do not run polish yourself.

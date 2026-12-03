# shape (Build)

Plan a feature as a Fuselage component composition tree before writing code. No product code written. Confirms with the user before craft builds.

## Inherit first

- Setup per SKILL.md has run: version pinned, vocabulary resolved live from the installed package — never memory.

## Discover first — required

Before producing any composition tree, conduct ≥1 Q-round (2-3 questions per round, up to 3 rounds):

- **Purpose** — what user job does this feature serve?
- **Audience** — admin / end-user / power-user / first-time?
- **Edge cases** — what fails / what's allowed / what's blocked?
- **Scope cut** — what is explicitly OUT of this feature?

Ask only what is not already obvious from the user's brief. If everything is obvious, skip and proceed; otherwise stop and wait for answers.

Compose the tree only after the discovery answers are in.

## Flow

1. **Decompose the UI.** Sketch the component tree. What is the top-level container (Page, Modal, Sidebar)? What are the child sections? What goes inside each (inputs, buttons, cards, lists)?

2. **Choose Fuselage components.** For each role in the tree, pick the right Fuselage component. Where none fits, plan a named container for the role (`SettingsSection`, not `FlexRow`), built from `Stack` or `Box`. The screen uses the container, not raw `Box`. Button for actions, Field/FieldLabel/FieldRow for inputs, Callout for messages, Tabs for navigation, Modal for overlays, Table for data, Avatar for identity, Tile for cards.

3. **Token and prop plan.** For each component, decide the token names: color scheme (`color=` bare text token, `borderColor=` bare stroke token, `backgroundColor=` full `surface-*` name or bare — resolve real names with `fuselage-resolve semantic`). Spacing rhythm (padding/margin/gap on x* scale, resolve with `fuselage-resolve spacing`); plan spacing between siblings as a container's `gap`, because on Fuselage ≥1.0 only `Box` takes styling props. Type hierarchy (`fuselage-resolve fontscale`). Elevation (depth via `elevation=`, resolve with `fuselage-resolve elevation`). BorderRadius (resolve with `fuselage-resolve radius`).

4. **State coverage.** List all states the feature must support: loading (via `Throbber` or Button `loading`), empty (custom empty state with `Callout` or icon), error (via `Callout` or `FieldError`), disabled (via component prop), success (via `Callout type='success'` or check icon). Do not leave any state blank.

5. **Accessibility approach.** Inputs inside `Field` + `FieldLabel` (never hand-wired labels), linked with `htmlFor` and `aria-describedby`. Keyboard navigation (Tab, Enter, Escape), and one keyboard model per list (`Select`, `Menu`, or a composite list). Focus order is logical. Reduced motion honored (no auto-play, no flash). Semantic HTML preserved (no `<div role='button'>`).

6. **Responsive strategy.** Which sections change layout on mobile vs desktop? (Sidebar becomes hamburger menu? List becomes card grid?) Which props respond to breakpoints (padding, font size, grid columns)? Use `useBreakpoints` / `useMediaQuery`.

7. **Open questions.** Anything missing from Fuselage that the design needs? (New component, new token, new prop?) Surface it as a blocker to be resolved in the Fuselage repo before coding.

## Output

A clear composition plan in text or diagrams. Example (illustrative, written against Fuselage
2.0). Resolve real names live. Before 2.0, `Modal` takes no `onSubmit`: drop it and the
`type='submit'`, and handle the save button's `onClick`. Before 1.0, use a flex `Box` for
`Stack`. Before 0.85, use the boolean Button props (`primary`, `secondary`):

```
<Modal onSubmit={save}>
  <ModalHeader>
    <ModalTitle>Create User</ModalTitle>
  </ModalHeader>
  <ModalContent>
    <Stack direction='column' gap='x16'>
      <Field>
        <FieldLabel>Name</FieldLabel>
        <FieldRow>
          <TextInput placeholder='John Doe' />
        </FieldRow>
        <FieldHint>Full name or alias</FieldHint>
      </Field>
      <Field>
        <FieldLabel>Email</FieldLabel>
        <FieldRow>
          <EmailInput />
        </FieldRow>
        <FieldError>Invalid email (if error state)</FieldError>
      </Field>
    </Stack>
  </ModalContent>
  <ModalFooter>
    <ButtonGroup align='end'>
      <Button variant='secondary'>Cancel</Button>
      <Button variant='primary' type='submit'>Save</Button>
    </ButtonGroup>
  </ModalFooter>
</Modal>
```

Include state variations (loading, error, empty) and responsive notes.

## No code, no gate. Hand off to craft.

This command produces a design plan, not product code. When the user confirms the shape, move to craft to build it under the laws.

## Fuselage specifics

Resolve the current vocabulary live: `fuselage-resolve all`. Type gate is authoritative for spacing, elevation, radius. This plan uses Box for layout, Button for actions, Field family for inputs, Callout for messages, Modal/Tabs/Table for structure, Avatar/Tile for cards, Throbber for loading, hooks like useBreakpoints, and semantic tokens for color, spacing, type, depth, and corners.

## STOP after shape

Shape output is a **plan**, not a green light.

After presenting the composition tree:

- **HALT** — do NOT proceed to `craft`, do NOT write code
- Ask the user to confirm the plan, modify, or hand off explicitly with `/craft`
- Treat silence as "not yet confirmed"; do not infer approval

This stop is non-negotiable. If the user invoked `/craft` directly (skipping `/shape`), follow craft.md's own shape-confirmation gate instead.

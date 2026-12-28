---
name: careui-button
description: Choose the right CareUI Button variant and hierarchy. Use whenever you add, change or review a <Button>, buttonVariants(), a dialog/form footer, a table row action, or any link styled as a button.
---

# CareUI Button: which variant, which hierarchy

Pick the variant by how important the action is, not by how it looks. Never style a Button with colour classes.

## Hierarchy (strongest → quietest)

| Level | Variant | Meaning | Max per region* |
|---|---|---|---|
| 1 | `default` | THE main action | 1 |
| 2 | `secondary` | Alternative that also advances the task (brand outline) | 1–2 |
| 2 | `outline` | Neutral supporting action (the workhorse) | ≤3 visible |
| 3 | `tertiary` | Minor action, soft fill | any |
| 4 | `ghost` | Icon-only / repeated row or toolbar action | any |
| – | `link` | Navigation only | any |
| – | `destructive` | Starts a destructive flow (opens a confirm, or can be undone) | 1 |
| – | `destructive-solid` | Final irreversible confirm, only inside an AlertDialog | 1 |

*Region = page header, dialog, sheet, form, card.

## Decide in this order (stop at the first match)

1. Navigates without changing data? → `link`, or `buttonVariants()` on `<a>`/`<Link>` (never `<Button>`).
2. Deletes, discontinues, revokes or cancels something permanent? → `destructive` to open the confirm, `destructive-solid` for the final confirm.
3. THE main action here? → `default`
4. Alternative that also completes the task (Save draft, Save & add another)? → `secondary`
5. Ordinary supporting action (Cancel, Back, Edit, Filter, Export, Print)? → `outline`
6. Minor action that should still look like a button (Clear filters, Show more)? → `tertiary`
7. Icon-only, or repeated on every row or toolbar? → `ghost` + `aria-label`
8. Not sure? → `outline`

## Fixed pairings

- Dialog / sheet footer: `outline` Cancel · `default` [Verb object] (primary rightmost)
- Destructive confirm: `outline` Keep/Cancel · `destructive-solid` Delete [thing]
- Form footer (in page): `default` Save · `outline` Cancel (left-aligned, primary first)
- Form with a draft: `outline` Cancel · `secondary` Save draft · `default` Submit
- Page header: `outline` Export · `default` Add [thing]
- Table row: `ghost` icon buttons, or one `ghost` ⋮ menu
- Card: `outline` (or `secondary`) + `ghost` ⋮
- Empty state: one `default`

## Hard rules

- Only one `default` per region. Never put `default` and `destructive-solid` in the same group.
- Cancel / Back / Close are never `default` or `secondary`.
- `link` never has an `onClick` that changes data. Navigation is never a `<Button>`.
- `tertiary` / `ghost` are never the main action or a submit.
- `destructive-solid` only inside an AlertDialog.
- Only `link` is underlined. Never add `underline`, `bg-*`, `text-*`, `border-*` or `outline-*` to a Button.
- Icon-only buttons need `aria-label` and a Tooltip with the same text.
- A text-only `ghost` must have an icon or sit in a group of actions. Otherwise use `tertiary`.
- On `bg-muted` surfaces (table headers, sidebars, muted panels), prefer `outline` over `tertiary`/`ghost` until the surface-safe fill ships.
- Labels are verb + object ("Save prescription", "Discharge patient"), never "OK" / "Yes" / "Submit" alone.
- Loading: keep the label, add `<Spinner data-icon="inline-start" />`, set `disabled` + `focusableWhenDisabled`.
- Don't silently disable a submit. Keep it enabled and show validation, or explain why it's disabled.
- Keep size `default` for primary actions. `xs`/`sm` only in dense desktop tables and toolbars.

## Links styled as buttons

```tsx
<Link to="/patients/new" className={buttonVariants({ variant: "outline" })}>Register patient</Link>
<Link to={`/patients/${id}`} className={buttonVariants({ variant: "link" })}>View patient</Link>
```

## When no rule fits

Use `outline`, and leave a `// TODO(button-variant): <why it's unclear>` comment so a human reviews it. Don't invent styles.

Full guideline: docs/button-usage.md

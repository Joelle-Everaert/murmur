## Next.js version

This project runs Next.js 16, which has breaking changes from older versions: APIs, conventions
and file structure may differ from your training data. Read the relevant guide in
`node_modules/next/dist/docs/` before writing Next.js code, and heed deprecation notices.

## Design

Keep new UI in line with what already ships; reuse the existing classes before inventing new ones.

- Colours come from the tokens in `app/globals.css` (`ink`, `ink-2`, `ink-3`, `line`, `paper`,
  `surface`). Cobalt is an accent for active states (selected check, playing preview), never for focus.
- Focus: a field shows `focus-within:border-ink`; a control shows a thin ink ring
  (`focus-visible:ring-1 focus-visible:ring-ink`). No halos, no tinted rings.
- Cards: `rounded-lg border bg-surface`; clickable ones show `cursor-pointer` and a
  hover shadow (`hover:shadow-around` on the studio voice row, lift + `hover:shadow-soft` on the
  picker cards).
- Text: secondary copy `text-xs text-ink-2`, numbers in `font-mono`.

## Comments

Only comment what the code cannot say on its own: a non-obvious reason, a workaround, a browser
quirk. Never restate what the code, a name or a type already makes clear.

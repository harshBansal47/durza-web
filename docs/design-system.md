# Durza design system

One theme, one set of primitives. If a page needs something below, use it instead of typing classes.

## Theme
- **Palette (warm, global):** `paper #fffdfa`, `paper-alt #f8f1e7`, `ink #1c1610`, `ink-soft #5c5347`,
  `ledger-line` (10% ink). The old cool palette and the `hx-portal lx` re-theme are gone: `.lx` is an empty alias.
- **One orange.** `accent`, `inkblue`, `rust`, `vermilion` and `durza-deep` are all `#c2410c` (4.9:1 on paper, safe for
  small text). `durza` `#ee5a0b` is for fills and gradients only.
- Do not use Tailwind's `gray/slate/zinc/stone` scales or hard-coded hex for neutrals. Use the tokens above.

## Type: one voice per level (set centrally in `globals.css`)
| Level | Face | Where |
|---|---|---|
| `h1` | Space Grotesk 700 (`font-display`) | every route title |
| `h2` | Newsreader 600 (serif) | sections, articles |
| `h3` | Geist 600 | card and UI titles |
| body / UI | Geist; labels Geist Mono | |

## Primitives (all in `app/globals.css`, components layer)
- `.btn` + `.btn-primary | -outline | -ghost | -cta | -verified | -danger`, sizes `.btn-sm | .btn-lg`. Pills, 44px minimum.
- `.eyebrow` (mono label), `.eyebrow-pill`, `.lede`, `.grad-word` (orange gradient word in a title).
- `.surface` (bordered card), `.surface-tint` (soft orange panel), `.chip` (link pill), `.page-header`.
- Radii: `--radius-lg` 20px for cards, `--radius-xl` 28px for page headers and heroes.

## Shared components
- `ListingHero`: hub pages (stores, categories, guides, ...). `PageHeader`: every other route. They are the same family.
- `PageTitle`: use for any title; `h1` gets the display face automatically.
- `LegalPage`: About, Contact, Privacy, Terms, Affiliate Disclosure.
- Container: `mx-auto max-w-6xl px-4 sm:px-6` (header, content and footer share it).

## Rules
- Never remove the base block of `.btn`. (A refactor once did, which left every button at 50% opacity with no padding.)
- Persuade with clarity, not pressure: no fake urgency, no countdowns, no implied endorsement badges.
- **Storefronts:** lead with the actual products, not editorial copy. Use real product imagery, concise product names, merchant attribution, and only source-provided prices; show an MRP or discount only when the supplied numeric values support it. Keep category navigation and useful filters close to the product grid, and keep affiliate disclosure visible.

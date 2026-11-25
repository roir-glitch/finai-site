# FINAI site – Design

Approved direction: clean, Apple-style. Reference screens (approved preview) are in `design/reference/`:

- `Home.dc.html` – home page, all sections.
- `Account.dc.html` – customer area, "My courses" + "Purchases & invoices".

These are design-canvas files, not app code. Read their markup for layout, spacing, sizes and copy, then rebuild them as Next.js components with Tailwind. The `<sc-for>` blocks repeat over the arrays in each file's `renderVals()`.

Also load the `apple-design` skill (`github.com/emilkowalski/skills`) before writing UI, and apply its motion and interaction rules on top of the tokens below.

## Tokens

| Token | Value | Use |
| --- | --- | --- |
| `bg` | `#fbfbfd` | Page background |
| `surface` | `#ffffff` | Cards, white sections |
| `surface-2` | `#f5f5f7` | Feature cards, plan cards, footer, account background |
| `ink` | `#1d1d1f` | Main text, dark plan card, dark buttons |
| `ink-2` | `#424245` | Nav and footer links |
| `muted` | `#6e6e73` | Secondary text |
| `muted-on-dark` | `#a1a1a6` | Secondary text on dark card |
| `line` | `#e5e5ea` / `#f0f0f2` | Borders and dividers |
| `accent` | `#0071e3` | Primary buttons, icons |
| `link` | `#0066cc` (hover `#004f9e`) | Text links |

Category tints (course cover tiles, until real covers exist):

| Category | Tint | Label ink |
| --- | --- | --- |
| Automation | `#e8f1fd` | `#0b4a8f` |
| AI for Business | `#eef4e8` | `#2f5a1b` |
| AI Fundamentals | `#f4ecfb` | `#5b2a86` |
| Prompt Engineering | `#fdf1e6` | `#8a4a0f` |
| Others | pick from the same family; label ink must pass 4.5:1 on the tint | |

## Type

- Font: Inter (400/500/600/700) with `-apple-system, system-ui` fallback.
- Hero H1: `clamp(48px, 8vw, 96px)`, 700, line-height 1.02, letter-spacing -0.035em.
- Section H2: `clamp(36px, 5vw, 56px)`, 700, line-height 1.07, letter-spacing -0.03em, ends with a period ("The Difference.").
- Eyebrow above H2: 17px, 600, `muted` (accent blue in the hero).
- Lead text: 21px, line-height 1.45, `muted`. Body 15–17px.

## Shape and layout

- Content max-width 1120px (hero text 980px), side padding 24px, section padding 112px vertical.
- Radii: cards 20–24px, guarantee band 28px, buttons fully rounded (pill, 980px).
- Shadow on white cards: `0 1px 2px rgba(0,0,0,.04), 0 8px 32px rgba(0,0,0,.04)`.
- Grids: `repeat(auto-fit, minmax(300–320px, 1fr))`, gap 20px. Everything stacks on phones; nav wraps.
- Icons: thin stroke SVG (1.6–1.8px), accent blue. No emoji.
- Buttons: primary = accent fill, white text; secondary = 1px accent outline; dark = ink fill.
- Pricing: middle plan (Professional, "Most Popular") is the dark card.
- No gradients, no left-border cards.

## Accessibility

Real `<a>`/`<button>`/`<label>`; text contrast ≥ 4.5:1; touch targets ≥ 44px; visible focus rings.

# ExteriorMath calculators

Static Astro site: roofing, fence and deck calculators. Built from `Calculator Site Design` (deep-blue accent).

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies (Node ≥ 22.22) |
| `npm run dev` | Dev server at http://localhost:4321 |
| `npm test` | Vitest — every formula in `src/lib/calc/` |
| `npm run build` | Run the tests, type-check (`astro check`), then build to `dist/` |
| `npm run preview` | Serve the built site |

## Environment (`.env`, see `.env.example`)

| Variable | Purpose |
| --- | --- |
| `PUBLIC_ADSENSE_CLIENT` | `ca-pub-…`. While empty, **no ad code and no ad space** is rendered. |
| `PUBLIC_ADSENSE_SLOT_SIDEBAR` / `_BELOW_TOOL` / `_IN_CONTENT` | Ad-unit IDs per placement. A placement without an ID is not rendered. |
| `PUBLIC_AD_PLACEHOLDERS` | `true` shows dashed boxes where ads go (layout review only; ignored once a client ID is set). |

## Pages

| Route | What it is |
| --- | --- |
| `/` | Homepage with the compact roof pitch calculator |
| `/roof-pitch-calculator/` | Rise & run / angle / pitch, ft-in or metric, live diagram |
| `/rafter-length-calculator/` | Gable rafters: length, ridge height, cut angles, count, board length |
| `/lean-to-roof-calculator/` | Single-slope roof: pitch, high side height, rafter length, minimum slope check |
| `/roofing-calculator/` | Squares, bundles, underlayment, drip edge (`?pitch=` carries over from the pitch tool) |
| `/fence-calculator/` | Posts, rails, pickets, concrete bags |
| `/fence-cost-calculator/` | Wood, panel or chain link cost from the user's own prices (no prices ship) |
| `/deck-calculator/` | Boards, joists, rim joists, screws |
| `/guides/[slug]/` | Guide template; articles are MDX files in `src/content/guides/` |
| `/about/` `/contact/` `/privacy/` `/terms/` `/methodology/` | Content pages |

### Adding a guide

Create `src/content/guides/<slug>.mdx` with the frontmatter used by `how-to-measure-roof-pitch.mdx`.
`<PitchMini variant="inline" />` embeds the calculator; place at most one `<AdSlot placement="inContent" />`, well after it.

## Where things live

- `src/lib/calc/` — pure formula functions (no DOM). Tests in `tests/`.
- `src/lib/tools/` — per-tool validation, unit conversion and display (pure, tested).
- `src/lib/url-state/` — shareable URL ⇄ input state.
- `src/components/tools/` — calculator UI blocks; behaviour in `src/scripts/`.
- `src/components/AdSlot.astro` — fixed-size ad slots (no layout shift).
- `src/config/site.ts` — brand, author, owner, contact email, legal dates, feature flags (`showCostCard`, `showQuotesCta` are off).
- `src/styles/tokens.css` — design tokens as CSS custom properties.

## No placeholders, no unverified claims

`npm run build` ends with `scripts/check-placeholders.mjs`, which fails the build if any built page or its JSON-LD contains a bracket placeholder such as `[Something]`.

There is no expert reviewer yet, so the site makes no "verified" or "reviewed by" claims. Add reviewer details (and a `reviewedBy` in structured data) only after a real review has happened.

## Feature flags (`src/config/site.ts`)

- `showCostCard: false` — the installed-cost card on the roofing page. It also needs real `low` / `typical` / `high` figures passed to `<CostCard>`; no example prices ship.
- `showQuotesCta: false` — the "Get 3 quotes" button. When switched on it renders disabled until an `href` is supplied.

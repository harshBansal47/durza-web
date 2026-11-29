# Credit Cards Redesign — Plan

## Scope and guardrails

Work is frontend-only on `feat/credit-cards-redesign`. The backend repo, database, production systems and global navigation are out of scope. Cards always render from the catalogue; facts, editorial notes and source links are optional and are shown only when present.

The redesign is editorial and useful rather than pressure-led. Every displayed fact must come from `card.facts` (each fact has `source_url` and `verified_at`) or `card.editorial`. Missing data is omitted or shown as `Not verified yet`; no fee, reward, lounge, interest or eligibility value is inferred. No tracking destination is rendered: outbound actions always use `/go/card/{slug}?src=...`.

## Required reading

- `CLAUDE.md`, `AGENTS.md`, and the bundled Next.js 16 docs in `node_modules/next/dist/docs/`.
- Existing feature: `app/credit-cards/**`, `components/credit-cards/**`, `lib/credit-cards.ts`, `lib/credit-card-pages.ts`, `lib/credit-card-flags.ts`, `lib/sitemap-entries.ts`, `components/bank-offers/CreditCardsDiscovery.tsx`, `app/bank-offers/page.tsx`, `app/go/card/[slug]/`, `scripts/fetch-credit-card-images.mjs`, `components/listing/ListingHero.tsx`.
- In-repo quality bar: `components/store-templates/LuxuryTemplate.tsx`, `GuideTemplate.tsx`, `shared.tsx`, `Blocks.tsx`, `util.ts`, and global CSS tokens.
- `CLAUDE.md` §13 requires `docs/seo/README.md` before content changes affecting query visibility. That file is absent in this checkout. Decision logged below; no keyword claims or new query ownership are invented.

## Phase plan

### P1 — Card colour and orientation

Add `scripts/credit-cards/build-accents.mjs`, generate `lib/credit-card-accents.json` from `public/media/credit-cards/*-640.webp` with `sharp`, add `lib/credit-card-accent.ts`, and register `npm run cards:accents`. The generated file is keyed by card slug with `{ hex, tone, orientation }`. Unknown slugs receive a neutral fallback. Commit the generated JSON.

### P2 — Types and helpers

Extend `lib/credit-cards.ts` backward-compatibly: new optional fact types and labels, `FACT_GROUPS`, optional `editorial.best_for` and `editorial.verdict`, and pure helpers for amounts, key numbers, grouped facts, sorting, needs, summaries and claim linting. Keep `cardDescription` intact for metadata. Confirm every new `src` value matches `CARD_SRC_RE` and is accepted by the redirect route.

### P3 — Components

Refresh reusable components with persuasive layout:

- `CardArt` replaces the old thumbnail treatment with orientation-aware tinted art panels, explicit dimensions, and the existing placeholder behaviour.
- `CreditCardTile` uses art-first composition, issuer eyebrow, serif name, verified key numbers, optional authored `Good for` tags with criterion, main and Apply actions, and reduced-motion-safe hover.
- Shared `KeyNumbers`, `FactGroups`, `VerdictPanel`, `SourcesPanel`, `StickyApplyBar`, `DisclosureInline`, `SortBar`, chips, `ComparePicker`, and `CompareTable`.
- Keep `CardDisclosure`, `CreditCardCta`, `Breadcrumbs`, `PageTitle`, and existing disclosure copy intact; condense only around the CTA and render full text once.

### P4 — Pages

Build the hub, need hubs, issuer hub, card detail and noindex compare pages from the same server-rendered pieces. Default order remains alphabetical by issuer then name. Need hubs exist only from authored `best_for` data; if no card has that data, no chips or pages render. Preserve preview mode, freshness notices, indexability thresholds and empty states.

### P5 — Live bank offers block

Investigation result: bank offers are grouped from regex matches over free-text coupon copy; `CouponPublic` has no bank or issuer field. An alias map would bridge two independent taxonomies and the count would still be “live offers mentioning a bank,” not “offers for this issuer’s cards.” Decision: skip P5 as specified rather than imply eligibility. Rationale and alternative recorded in `DECISIONS.md`.

### P6 — Bank-offers discovery

Refresh `CreditCardsDiscovery` to use `CreditCardTile` in compact mode, preserving its additive framing. Do not touch `BankCardMatcher`.

### P7 — Performance and SEO

Replace `force-dynamic` with `revalidate = 300` on the hub, issuer, need and card pages; keep preview and redirect dynamic. Keep titles, canonicals and JSON-LD rules; compare is always `noindex,follow`. Extend sitemap entries/tests for indexable need hubs and exclude compare and `?sort=` URLs.

### P8 — Copy

Add a frontend claim-lint helper and tests covering all new UI strings and banned phrases, including the original and expanded lists. Keep approved labels and never imply endorsement, approval, urgency or ranking by payout.

### P9 — Tests

Synthetic fixtures only. Cover helpers, old-shape API compatibility, rendering safety, disclosure count, JSON-LD exclusions, compare validation, sitemap and flag-off behaviour.

### P10 — Visual QA

Build a render harness with synthetic fixtures and real local art, including landscape and portrait cards, a no-image card, a long name and a core-facts-only card. Capture 1280 px and 390 px screenshots if a headless browser is available; otherwise state plainly that visual verification was not possible.

## Logged decisions (summary; full entries in `DECISIONS.md`)

1. **Missing `docs/seo/README.md`.** Proceed without inventing SEO evidence; use only already-defined feature routes and factual, data-derived copy. Alternative: block the task, which would leave the approved redesign undone.
2. **P5 skipped.** Do not create an issuer-to-bank eligibility claim from regex-matched coupon text. Alternative: a narrower “offers mentioning this bank” block, which is outside the requested wording and would add taxonomy risk.
3. **Sort and ISR.** Keep `revalidate = 300` as requested, with canonical plain hub and explicit labelled sorts. `?sort=` is never indexed or sitemapped. Alternative: client-side sorting would add unnecessary JS and weaken the server-rendered contract.
4. **Unknown API fields.** Treat all new fields as optional and ignore unknown keys. Alternative: strict validation would break old-shape responses.
5. **Accent derivation.** Use saturation-weighted non-white/non-black pixels, clamp lightness, and fall back to neutral for monochrome art. Alternative: dominant colour is more faithful but frequently produces dark, loud tiles that fight the quiet editorial frame.

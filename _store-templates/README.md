# Durza store templates

> **Historical / superseded:** this README describes the original Phase 1 JSON-document package. The JSON files and their filesystem loader/registry have been permanently removed; store pages are now DB-only (`editorial_contents`) and tests use in-memory TS fixtures. See `PHASE2_STATUS.md` and `STORE_PAGE_EDITORIAL_CONTRACT.md` for the current state.

Four store templates were originally paired with a JSON document for each custom store page, so the custom
folders could eventually be deleted and everything managed through the system.

Built against `main` as of 29 Nov 2026. Verified by applying this package to a **pristine checkout
of `main`**: type-check clean, 80 tests pass (your full suite also passes: 95 files, 675 tests).

## The four templates

| Template | For | Stores | What it looks like |
|---|---|---:|---|
| `basic` | Every store with no JSON document | all the rest | **Unchanged.** Your existing offers ledger (`StorePageClient`). |
| `luxury` | Image-led brands: bags, jewellery, fragrance, lingerie, footwear | 10 | Ivory/champagne editorial, serif display type, gold hairlines. Image-led hero and "the edit" grid. Stores with no photography get a refined typographic plate instead of a broken layout. Numbered "mood" matcher. |
| `guide` | Descriptive buying guides (Acer/Asus lineage) | 21 | Dark hero with accent glow, glass highlight cards, **promo window as data** (shows "Live now" / "Promo ended" itself), deal cards with price/MRP/savings/specs, matcher, lineup, comparison, tips. |
| `showcase` | Commerce-first stores: CTA, short guidance, live offers | 41 | Compact hero with logo plate and live-offer count, **offers directly under the hero**, then matcher, tips, "worked example" receipt, links, FAQ. |

Screenshots of real output are in `_reference/screenshots/` (Palmonas, Asus desktop and mobile,
Alpino, Guvi, Charles & Keith mobile).

`_reference/classification.csv` gives every store's template, confidence, reason, and whether it
needs a human look. **12 stores are flagged borderline** (e.g. Levi's, Lavie, Blissclub could be
luxury; Croma and Dot & Key could be guide). To move a store, change one field, `"template"`, in its JSON.
Every document renders in every template.

## How it works

- **Static vs live.** The JSON holds the editorial layer (hero, blocks, FAQs, links). Offers, stats,
  logo and the Admitad forced link still come from your API (`getStoreDestination`), exactly as on
  the custom pages today. A page can never advertise an offer the backend doesn't have.
- **One contract.** `lib/store-pages/schema.ts` (Zod) validates every document. `load.ts` reads
  JSON today; swap `readRaw` for a DB call later and nothing else changes.
- **Links keep their mechanism.** Your pages use four, so each CTA records `via`:
  `go` (`/go/{slug}?src=`, 441 links), `vcommission` (deep links, 11), `admitad-out` (Asus
  `/out?program=36176`, 5), `direct` (Amazon, 36). The template rebuilds the exact URL, and the
  forced Admitad href overrides `go`/`vcommission` but not `/out`, as on the original Asus page.
- **SEO parity.** Metadata reuses `customStoreMetadata`, so the thin-page `noindex` guard (no live
  offers) still applies. FAQ JSON-LD, breadcrumbs and `RelatedGuides` are carried over.

## Install

Unzip over the repo root (paths mirror the repo), then:

    git apply route-integration.patch      # app/stores/[slug]/page.tsx
    npx vitest run components/store-templates

`route-integration.patch` makes `[slug]` serve a store from its JSON when one exists, and keep its
current behaviour otherwise. Nothing changes for any store until its custom folder is removed.

## Migrating a store (one at a time)

1. Open `/store-template-preview/{slug}` (hidden, `noindex`; off in production unless
   `STORE_TEMPLATE_PREVIEW=1`) beside the live `/stores/{slug}`.
2. Happy? Delete the custom folder and remove the slug from `lib/custom-store-pages.ts`.
3. `/stores/{slug}` is now served by the template.

**Do not delete these folders whole.** They contain working interactive tools that JSON cannot
represent: `app/stores/firstcry/{club-calculator,baby-gear-finder,diaper-cost-tracker}` and
`app/stores/havells/bldc-calculator`. Delete only their `page.tsx`/`client.tsx`. (Next then falls
through to `[slug]` for `/stores/firstcry`, while the tool routes keep working.)

## Decisions I made that you may want to reverse

- **Acer's "Limited-Time Offer… Don't miss out!" banner was not migrated.** It has no end date,
  so it's fake urgency, against your own rules. Recorded in that document's `legacy.notes`. The
  `guide` template instead expires deal cards from real dates.
- **Live-data fallbacks became template chrome, not content**, e.g. the "Offers refresh weekly…"
  message shown only when the API returns no offers. The showcase template has its own empty state.
- **Brand names** for 8 stores were set by hand (the extractor had taken page titles), e.g. `ASUS`, `GUVI`.
- Asus was reassembled in its true page order, with the dynamic `asus-india-*` links restored.

## What you should check (honest limits)

- **24 documents were converted by the generic path** and are flagged `needsReview: true`
  (`needs_human_review` in the CSV). They're complete, but block grouping and headings may be
  rougher than a hand-curated page. Completeness was audited by checking every text value on the
  old pages against the JSON: 12 strings are not in the rendered fields, all accounted for.
  7 are Asus label fragments already captured as structured data (promo window, eyebrows), 4 are
  luxury button labels whose "→" glyph I stripped, and 1 is the Acer banner I dropped on purpose.
  A further 45 UI strings (CTA verbs, class names) are kept in `legacy.chrome`, not rendered.
- **I visually checked 6 stores** (Palmonas and Charles & Keith, Asus and Guvi, Alpino and Nykaa;
  Charles & Keith and Asus also on mobile) in headless Chromium. The other 66 documents render
  without error and pass link and structure tests, but I haven't looked at each one. Expect a few
  to want touch-ups.
- **The `basic` template was not redesigned.** You called it the first of four, and it works, so I left it.
- **Offers, trust stats and FAQ reuse your existing components**, so inside the luxury template
  they look "site standard" rather than ivory-themed. Easy to restyle later.
- **Asus's Product JSON-LD was not carried over** (it was generated from its comparison data).
  The template route emits FAQ JSON-LD only.
- **Amazon (`amazon-in`) has 35 `link.amazon/<id>` URLs** that are not ASIN-shaped, which
  `data/collections.ts` itself called "legacy placeholders". Migrated as-is; please verify them.
- Promo state is computed at render time. With ISR, "Live now" can lag until the next revalidation.

## Contents

    data/store-pages/*.json              72 documents
    lib/store-pages/                     schema, load, live data, metadata
    components/store-templates/          Luxury/Guide/Showcase templates, block library, tests
    app/store-template-preview/[slug]/   hidden side-by-side preview route
    route-integration.patch              the one change to an existing file
    _reference/                          classification.csv, screenshots
    _tooling/                            the AST harvester + extractor that produced the JSON

The tooling re-derives the JSON from the custom pages (`node harvest.js && node build.js`); it is
only needed if you edit a custom page before migrating it.

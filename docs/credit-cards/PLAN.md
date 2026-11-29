# Durza Credit Cards — ClariFi Integration Plan

## Goal

Add a database-first, informational credit-card discovery section to Durza. Visitors read independently verified facts and, only if they choose, follow an internal `/go/card/{slug}` redirect to the issuer's application site through ClariFi tracking.

This is not lead generation. Durza collects no personal details, makes no approval promises, and never ranks cards by affiliate compensation.

## Branch

`feat/credit-cards-clarifi` in both repositories:

- `couponza` (FastAPI + PostgreSQL)
- `couponza-web` (Next.js)

## Source-of-truth rule

PostgreSQL is the only runtime source. The CSV is an import artifact only. The importer explicitly selects exactly three fields: `Card Name`, `Issuer`, and `Link`. No other input field is read, mapped, stored, logged, or used in a decision. There is no permanent JSON runtime file.

## Proposed database model

A new SQLAlchemy module `app/models/credit_card.py` adds:

| Table | Purpose |
| --- | --- |
| `credit_card_issuers` | Display name, stable slug, optional reviewed description and source, metadata |
| `credit_card_issuer_aliases` | Explicit alias spelling → issuer mapping; no inferred aliases |
| `credit_cards` | Name, slug, issuer FK, server-only application link, link status, publication status, review reason, timestamps |
| `credit_card_facts` | Typed factual claim, value, HTTPS source URL, `issuer-official`/`mitc` source type, verification date |
| `credit_card_editorials` | Optional summary, suitability copy, skip guidance, reviewer name/role/date |
| `credit_card_faqs` | Optional authored questions and answers |
| `credit_card_images` | Original image URL, persistent WebP references, dimensions, byte size, SHA-256, fetch time, processing status |

`click_events` gains a nullable `card_id` so card clicks use the existing click logger, bot filter, dedupe, privacy hash, and analytics channel.

Unique constraints cover issuer slug/name, card slug, issuer alias, card+fact+source, and card image ownership. Indexes cover publication status, link status, issuer, slug, and click card id.

An Alembic migration from the current head (`s1t2o3r4e5u6`) creates the tables and the click column. Migrations are run only against the development database.

## Data flow

1. `scripts/import_clarifi_cards.py --dry-run` (default) reads only the three permitted CSV fields, validates links and slugs, and reports counts.
2. `--write` runs a transactional, idempotent upsert into `credit_card_issuers` and `credit_cards`. Disabled and invalid links become drafts with a review reason. Re-imports never delete missing rows and never overwrite richer editorial/reviewed data.
3. A controlled Node/Sharp utility fetches images from `https://clarifi.money/cards/{slug}.png`, writes 640px and 320px WebP assets into the versioned `public/media/credit-cards/` directory, and emits temporary metadata. A Python importer upserts that metadata into `credit_card_images`.
4. Editors add facts and editorial content through authenticated API endpoints or SQLAdmin. Publication is an explicit action that runs the shared gate.
5. Public FastAPI endpoints expose publication-safe DTOs only. The stored tracking link never leaves the server and never appears in public JSON, HTML, logs, or client bundles.
6. Server-rendered Next.js pages read those DTOs. `/go/card/{slug}` asks the backend for the redirect and logs the click.

## Image storage

ClariFi has confirmed by email that its card image URLs may be used and images may be stored as WebP. There is no S3/object-storage provider in this repository. The reliable existing persistent location is the versioned `public/media/credit-cards/` directory, so generated WebPs are committed as deployment assets; original PNGs are never committed. Asset references and metadata live in PostgreSQL.

If the site later gains object storage, only `asset_640_path` / `asset_320_path` need to change; no page code reads ClariFi directly.

## Publication rules

`app/services/credit_cards/publication.py` is shared by the publication endpoint, public serialization, and tests. A card is eligible only when:

- publication status is `published` and link status is `active`;
- joining fee, annual fee, interest rate, minimum income, and network facts each have a value, HTTPS source URL, allowed source type, and non-future verification date;
- at least one fact is sourced from an issuer MITC document;
- no source hostname is on the aggregator blocklist;
- reviewer name, role, and review date exist;
- claim lint passes.

Freshness thresholds are centralized: 90 days adds an internal re-verification warning; 180 days makes the card non-indexable and shows a visible notice. The card remains eligible for display only while it passes the complete gate.

## Frontend integration

- Reuse `ListingHero`, `PageTitle`, `Breadcrumbs`, `JsonLd`, `AffiliateDisclosure`, `section-panel`, `info-card`, existing buttons/chips, paper/ink/ledger-line/orange tokens, and Newsreader/Geist typography.
- `/credit-cards` and `/credit-cards/issuer/[issuer]` use the shared hub shell and alphabetical issuer→card ordering.
- `/credit-cards/[slug]` follows the required content order and emits only `BreadcrumbList`, `WebPage`, and optional authored `FAQPage`.
- `/credit-cards/methodology` is draft copy awaiting owner and legal approval.
- `/credit-cards/preview/[slug]` is noindex, force-dynamic, and disabled in production unless `CREDIT_CARDS_PREVIEW=1`.
- All routes require `CREDIT_CARDS_ENABLED=1`; otherwise they return 404. The flag is server-only.
- `/bank-offers` gets a small discovery section below `BankCardMatcher`, shown only when the flag is on and eligible cards exist.
- Global navigation is intentionally unchanged.
- Sitemap adds a `credit-cards-0` shard containing only indexable card URLs plus indexable issuer/hub URLs; robots disallows `/go/card/` alongside the existing `/go/` rule.
- Privacy copy gains one accurate sentence about card-link click logging.

## Verification

Backend: migrations on the local development database, importer dry-run and explicit write, publication validator tests, redirect tests, API serialization tests, and the full pytest suite.

Frontend: TypeScript, ESLint, Vitest, production build, route HTTP sweep, sitemap/robots checks, and DOM checks for one H1, disclosure presence, sponsored link attributes, banned claims, and forbidden structured-data types.

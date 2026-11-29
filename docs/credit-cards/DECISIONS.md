# Credit Cards — Architecture Decisions

## 1. Separate tables instead of overloading `editorial_contents`

Guides, Reviews, Comparisons and Collections are article-shaped rows in `editorial_contents`. Credit cards are entity-shaped records with typed facts, issuer relationships, a private application link, review state, and image metadata. They need different constraints and different privacy rules. A dedicated set of tables keeps those concerns explicit while still following the existing UUID/timestamp/migration conventions.

The existing editorial governance tables (`authors`, `methodologies`, `topics`) remain the model for ownership and review discipline; card editorial copy is kept in a card-specific table so facts and opinions never share a row.

## 2. Only three input fields

The importer selects `Card Name`, `Issuer`, and `Link` by exact header name. It does not inspect, carry, log, or persist any other input field. Any extra field is ignored at the column-selection boundary. Tests use synthetic extra columns with neutral names to prove the boundary.

No field from the input source is used to infer audience, eligibility, value, or order.

## 3. Link handling

- Valid: HTTPS URL whose hostname is exactly `linkzip.in`. No subdomains are enabled because no approved subdomain was confirmed.
- Disabled: exact value `Temporarily disabled`.
- Invalid: anything else, including empty, malformed, non-HTTPS, or unapproved hostnames.

The original URL is stored unchanged; no parameters are appended anywhere. Disabled and invalid records stay in PostgreSQL as drafts with a review reason. Public APIs never include the link field.

## 4. Issuer normalization

Issuer display names from the permitted input field are preserved verbatim on first import. Slugs are generated deterministically (lowercase, non-alphanumeric runs → hyphens). Aliases are applied only when present in an explicit reviewed mapping table. No fuzzy matching, no learned aliases, no automatic merging of similarly named issuers.

## 5. Idempotent, non-destructive import

Imports upsert by stable slug. A later source file that omits a card never deletes its database row. Editorial content, facts, reviewer details, publication status, and manually reviewed link decisions are protected from re-import overwrites. `--force` is not added for this importer because there is no safe reason to overwrite reviewed card data from a catalogue export.

## 6. Images

ClariFi confirmed by email that card image URLs may be used and saved as WebP. Slug derivation from the card name is deterministic: lowercase, non-alphanumeric runs → hyphens; for names containing `+`, exactly two variants are tried (remove it, or replace it with `plus`). No other guesses.

Fetching is allowlisted to `clarifi.money`, HTTPS-only, 15s timeout, 5 MB cap, PNG/JPEG/WebP only, concurrency 4, at least 200ms between starts, two retries, `DurzaBot` user agent, and content validation before Sharp conversion.

There is no object-storage service in the current backend. Committed WebP assets under `public/media/credit-cards/` are the durable option that matches the existing deployment; temporary local files are never treated as the asset store. If object storage is introduced later, only stored asset paths change.

## 7. Publication gate

One Python module owns required facts, approved source types, the blocked-source hostname list, reviewer requirements, freshness thresholds, and claim lint integration. Public serialization calls the same evaluator used by the publication endpoint. Tests call it directly. Frontend pages receive only the computed verdict, so there is no second implementation to drift.

## 8. No invented facts or editorial content

The implementation creates zero real-card facts and zero real-card editorial copy. All published cards remain drafts until a human researches official issuer pages and MITC documents and explicitly publishes them. Missing values stay null/absent. Placeholder images are CSS-based and show issuer plus card name.

## 9. Claim lint

Banned promotional language is blocked unless it is a sourced, qualified factual statement. Fee-related wording is checked against sourced fact values. The lint is advisory at authoring time and mandatory at publication time; it never rewrites editor copy.

## 10. Redirect route

`/go/card/[slug]` mirrors the store `/go` convention: GET-only, 302, `no-store`, `X-Robots-Tag: noindex, nofollow`, forwarded visitor IP hash and user agent, `src` sanitized by `^[a-z0-9_-]{1,40}$` (fallback `site`), and no destination in the response body. Backend 404s are returned to the client rather than falling back to a different URL. `HEAD` is not a click.

## 11. Structured data and indexing

Only `BreadcrumbList`, `WebPage`, and authored `FAQPage` are emitted. No `Review`, `AggregateRating`, `Offer`, or `Product`. Hub indexing needs at least 6 eligible cards; issuer pages need at least 3; card pages need the full gate, freshness, and published status.

## 12. Global navigation

Unchanged. The only integration into an existing page is a small discovery block below `BankCardMatcher` on `/bank-offers`, gated by the feature flag and the presence of eligible cards. This avoids redesigning unrelated navigation while still giving the section an entry point.

## 13. Feature flags

`CREDIT_CARDS_ENABLED=1` is required on both backend and frontend; default off. `CREDIT_CARDS_PREVIEW=1` additionally permits the preview route in production. Both are server-only reads, never `NEXT_PUBLIC_*`.

## 14. Out of scope

No forms, personal-data capture, calls, approval promises, invented facts, comparison/versus pages, commission-based ordering, ratings, production database changes, or deployment.

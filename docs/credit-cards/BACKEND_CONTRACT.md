# Credit Cards — Optional Backend Contract Additions

The redesign works with the current public API. Every field below is optional and additive: older responses still render, unknown fact types fall into `Other verified details`, and missing editorial data renders as nothing.

No backend or database changes were made for this redesign.

## 1. Additional `fact_type` values

`CreditCardFact.fact_type` is already a string. These values would let more sourced facts join the existing groups:

- Costs: `fee_waiver`
- Eligibility: `minimum_age`
- Benefits: `reward_rate`, `lounge_access`, `fuel_surcharge`, `welcome_benefit`

Each fact still requires `value`, `source_url`, `source_type` and `verified_at`. Values remain verbatim from the source; the frontend never infers a condition or amount.

```json
{
  "fact_type": "reward_rate",
  "value": "Sample rate on eligible spends",
  "source_url": "https://issuer.example/sample-MITC",
  "source_type": "mitc",
  "verified_at": "2026-11-29T00:00:00Z"
}
```

## 2. `editorial.best_for[]`

An editor-authored array enables need tags and need hubs. A card with no `best_for` simply does not appear in that journey.

```json
{
  "editorial": {
    "summary": null,
    "who_it_may_suit": null,
    "who_should_skip": null,
    "reviewer_name": null,
    "reviewer_role": null,
    "review_date": null,
    "faqs": [],
    "best_for": [
      {
        "slug": "sample-need",
        "label": "Sample need",
        "criterion": "Sample criterion stated in words by an editor"
      }
    ]
  }
}
```

`slug` is validated as lowercase alphanumeric words separated by single hyphens. `label` and `criterion` are rendered verbatim; the criterion is visible wherever the tag appears. Ordering and counts never use commission data.

## 3. `editorial.verdict`

An optional editor-authored sentence shown in the verdict panel alongside `who_it_may_suit` and `who_should_skip`.

```json
{
  "editorial": {
    "verdict": "Sample verdict grounded in the sourced facts above.",
    "best_for": []
  }
}
```

## 4. Optional `updated_at`

An optional timestamp on the card and/or a fact, useful for reconciliation and display freshness. The frontend continues to use `verified_at` for its visible verification date unless `updated_at` is explicitly adopted by a future editor contract.

```json
{
  "updated_at": "2026-11-29T12:00:00Z"
}
```

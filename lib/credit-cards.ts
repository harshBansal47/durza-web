/**
 * Pure helpers for the publication-safe credit-card DTOs. Nothing here holds a
 * tracking URL or a second copy of the publication rules: `publication` is
 * computed once by the backend and merely interpreted on the client.
 *
 * All additive fields are optional so an older API response keeps rendering.
 */

export type CreditCardFactType =
  | "joining_fee"
  | "annual_fee"
  | "fee_waiver"
  | "interest_rate"
  | "minimum_income"
  | "minimum_age"
  | "network"
  | "reward_rate"
  | "lounge_access"
  | "fuel_surcharge"
  | "welcome_benefit";

/** Thresholds are configurable in the backend; the UI never hard-codes them. */
export interface CreditCardConfig {
  stale_after_days: number;
  unindexable_after_days: number;
  hub_min_cards: number;
  issuer_min_cards: number;
}

/** Kept for the existing metadata description and compact fact rendering. */
export const FACT_ORDER: CreditCardFactType[] = [
  "joining_fee",
  "annual_fee",
  "fee_waiver",
  "interest_rate",
  "minimum_income",
  "minimum_age",
  "network",
  "reward_rate",
  "lounge_access",
  "fuel_surcharge",
  "welcome_benefit",
];

export const FACT_LABELS: Record<string, string> = {
  joining_fee: "Joining fee",
  annual_fee: "Annual fee",
  fee_waiver: "Fee waiver",
  interest_rate: "Interest rate",
  minimum_income: "Minimum income",
  minimum_age: "Minimum age",
  network: "Network",
  reward_rate: "Reward rate",
  lounge_access: "Lounge access",
  fuel_surcharge: "Fuel surcharge",
  welcome_benefit: "Welcome benefit",
};

/** The five facts required by the publication gate; only these show "Not verified yet". */
export const CORE_FACT_TYPES = [
  "joining_fee",
  "annual_fee",
  "interest_rate",
  "minimum_income",
  "network",
] as const;

export const FACT_GROUPS = [
  { id: "costs", label: "Costs", fact_types: ["joining_fee", "annual_fee", "fee_waiver", "interest_rate"] },
  { id: "eligibility", label: "Eligibility", fact_types: ["minimum_income", "minimum_age", "network"] },
  {
    id: "benefits",
    label: "Benefits",
    fact_types: ["reward_rate", "lounge_access", "fuel_surcharge", "welcome_benefit"],
  },
] as const;

export type FactGroupId = (typeof FACT_GROUPS)[number]["id"] | "other";
export const OTHER_FACT_GROUP_LABEL = "Other verified details";

export interface CreditCardIssuer {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  eligible_count: number;
  is_indexable: boolean;
}

export interface CreditCardFact {
  fact_type: string;
  value: string;
  source_url: string;
  source_type: "issuer-official" | "mitc";
  verified_at: string;
  updated_at?: string | null;
}

export interface CreditCardImage {
  status: string;
  asset_640_path: string | null;
  asset_320_path: string | null;
  width: number | null;
  height: number | null;
}

export interface CreditCardFAQ {
  question: string;
  answer: string;
  sort_order: number;
}

export interface CreditCardNeed {
  slug: string;
  label: string;
  /** Editor-authored criterion; rendered verbatim wherever a need tag appears. */
  criterion: string;
}

export interface CreditCardEditorial {
  summary: string | null;
  who_it_may_suit: string | null;
  who_should_skip: string | null;
  reviewer_name: string | null;
  reviewer_role: string | null;
  review_date: string | null;
  faqs: CreditCardFAQ[];
  best_for?: CreditCardNeed[];
  verdict?: string | null;
}

export interface CreditCardPublication {
  checks: Record<string, boolean>;
  reasons: string[];
  freshness_days: number | null;
  stale: boolean;
  passed: boolean;
  is_indexable: boolean;
}

export interface CreditCard {
  id: string;
  name: string;
  slug: string;
  issuer: CreditCardIssuer;
  link_status: string;
  publication_status: string;
  review_reason: string | null;
  image: CreditCardImage | null;
  facts: CreditCardFact[];
  editorial: CreditCardEditorial | null;
  publication: CreditCardPublication;
  updated_at?: string | null;
}

export interface CreditCardList {
  items: CreditCard[];
  total: number;
}

export interface CreditCardIssuerList {
  items: CreditCardIssuer[];
  total: number;
}

/** Only lowercase, short tags reach analytics; anything else is `site`. */
export const CARD_SRC_RE = /^[a-z0-9_-]{1,40}$/;
export type CardSrc =
  | "card-page-hero"
  | "card-page-sticky"
  | "hub-grid"
  | "issuer-hub"
  | "need-hub"
  | "compare"
  | "bank-offers";

export function cardSrc(value: string | null | undefined): string {
  return value && CARD_SRC_RE.test(value) ? value : "site";
}

export function cardGoHref(slug: string, src: CardSrc) {
  return `/go/card/${encodeURIComponent(slug)}?src=${src}`;
}

function factsOf(card: CreditCard): CreditCardFact[] {
  return Array.isArray(card?.facts) ? card.facts : [];
}

export function humanisedFactLabel(factType: string): string {
  const words = factType.replaceAll("_", " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : "Verified detail";
}

export function orderedFacts(card: CreditCard): CreditCardFact[] {
  const byType = new Map<string, CreditCardFact[]>();
  for (const fact of factsOf(card)) {
    if (!fact || typeof fact.fact_type !== "string") continue;
    const bucket = byType.get(fact.fact_type) ?? [];
    bucket.push(fact);
    byType.set(fact.fact_type, bucket);
  }
  const known = new Set<string>(FACT_ORDER);
  const unknownTypes = [...byType.keys()].filter((type) => !known.has(type)).sort();
  return [...FACT_ORDER.flatMap((type) => byType.get(type) ?? []), ...unknownTypes.flatMap((type) => byType.get(type) ?? [])];
}

/** A description assembled only from facts that carry an approved source. */
export function cardDescription(card: CreditCard, max = 158): string {
  const parts = orderedFacts(card).map((fact) => {
    const label = FACT_LABELS[fact.fact_type] ?? humanisedFactLabel(fact.fact_type);
    return `${label}: ${fact.value}`;
  });
  const text = parts.join(". ");
  if (!text) return "Verified fees, eligibility and network details for this card.";
  if (text.length <= max) return `${text}.`;
  const clipped = text.slice(0, max - 1);
  const boundary = clipped.lastIndexOf(". ");
  return `${boundary > 0 ? clipped.slice(0, boundary) : clipped}.`;
}

/** One readable, on-page sentence. No field is named unless its fact exists. */
export function summarySentence(card: CreditCard): string {
  const pieces = orderedFacts(card).slice(0, 3).map((fact) => {
    const label = FACT_LABELS[fact.fact_type] ?? humanisedFactLabel(fact.fact_type);
    return `${label} ${fact.value}`;
  });
  if (!pieces.length) return "Not verified yet.";
  if (pieces.length === 1) return `${pieces[0]}.`;
  return `${pieces.slice(0, -1).join(", ")} and ${pieces[pieces.length - 1]}.`;
}

export function formattedDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(
        date,
      );
}

export function freshnessNotice(publication: CreditCardPublication): string | null {
  if (publication.is_indexable) return null;
  if (publication.stale) {
    return "This card's details were last verified more than 180 days ago. Check the issuer's site before applying.";
  }
  if (!publication.passed) {
    return "This card is shown for review only. Some required facts have not been verified yet.";
  }
  return null;
}

export function ctaLabel(issuerName: string): string {
  return `Apply on ${issuerName}'s site`;
}

export function ctaAccessibleLabel(card: CreditCard): string {
  return `Apply on ${card.issuer.name}'s site for ${card.name}`;
}

export interface InrAmount {
  min: number;
  max: number;
}

/**
 * Parse only unambiguous INR amounts. A range yields both bounds; sorting uses
 * the upper bound so a range is never presented as the cheapest option.
 */
export function parseInrAmount(value: string | null | undefined): InrAmount | null {
  if (typeof value !== "string") return null;
  const text = value.trim().toLowerCase();
  if (!text) return null;
  if (/^(nil|none|zero|₹?0|rs\.?\s*0|inr\s*0)$/.test(text)) return { min: 0, max: 0 };

  const range = text.match(/(\d[\d,]*(?:\.\d+)?)\s*(?:-|–|—|to)\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)/);
  if (range) {
    const min = Number(range[1].replaceAll(",", ""));
    const max = Number(range[2].replaceAll(",", ""));
    return Number.isFinite(min) && Number.isFinite(max) && min <= max ? { min, max } : null;
  }

  const numbers = text.match(/\d[\d,]*(?:\.\d+)?/g);
  if (!numbers || numbers.length !== 1) return null;
  const amount = Number(numbers[0].replaceAll(",", ""));
  return Number.isFinite(amount) ? { min: amount, max: amount } : null;
}

export interface KeyNumber {
  label: string;
  value: string;
  fact_type: CreditCardFactType;
}

const KEY_NUMBER_TYPES: CreditCardFactType[] = ["joining_fee", "annual_fee", "minimum_income"];
const KEY_NUMBER_LABELS: Record<string, string> = {
  joining_fee: "Joining fee",
  annual_fee: "Annual fee",
  minimum_income: "Min. income",
};

/** Up to three verified identity numbers; missing facts render as nothing. */
export function keyNumbers(card: CreditCard): KeyNumber[] {
  const facts = factsOf(card);
  return KEY_NUMBER_TYPES.flatMap((type) => {
    const fact = facts.find((item) => item?.fact_type === type && typeof item.value === "string");
    return fact ? [{ label: KEY_NUMBER_LABELS[type], value: fact.value, fact_type: type }] : [];
  }).slice(0, 3);
}

export interface FactGroup {
  id: FactGroupId;
  label: string;
  facts: CreditCardFact[];
}

/** Grouped list data; empty groups are omitted instead of leaving grid holes. */
export function factsByGroup(card: CreditCard): FactGroup[] {
  const facts = orderedFacts(card);
  const claimed = new Set<string>();
  const groups: FactGroup[] = FACT_GROUPS.map((group) => {
    const members: CreditCardFact[] = [];
    for (const fact of facts) {
      if (group.fact_types.includes(fact.fact_type as never) && !claimed.has(fact.fact_type)) {
        members.push(fact);
        claimed.add(fact.fact_type);
      }
    }
    // Re-use the same fact type when the API repeats it, under the same group.
    for (const fact of facts) {
      if (group.fact_types.includes(fact.fact_type as never) && !members.includes(fact)) members.push(fact);
    }
    return { id: group.id, label: group.label, facts: members };
  }).filter((group) => group.facts.length > 0);

  const others = facts.filter((fact) => !claimed.has(fact.fact_type));
  if (others.length) {
    groups.push({ id: "other", label: OTHER_FACT_GROUP_LABEL, facts: others });
  }
  return groups;
}

export type CardSortMode = "az" | "annual-fee-asc" | "joining-fee-asc";

export const CARD_SORT_MODES: { mode: CardSortMode; label: string; query: string | null }[] = [
  { mode: "az", label: "A–Z", query: null },
  { mode: "annual-fee-asc", label: "Lowest annual fee", query: "annual-fee-asc" },
  { mode: "joining-fee-asc", label: "Lowest joining fee", query: "joining-fee-asc" },
];

export function parseCardSort(value: string | string[] | undefined): CardSortMode {
  const raw = Array.isArray(value) ? value[0] : value;
  return CARD_SORT_MODES.find((item) => item.query === raw)?.mode ?? "az";
}

function firstFactValue(card: CreditCard, type: string): string | null {
  const fact = factsOf(card).find((item) => item?.fact_type === type && typeof item.value === "string");
  return fact?.value ?? null;
}

/** Stable sorting over verified numeric facts; unknown values always sort last. */
export function sortCards(cards: CreditCard[], mode: CardSortMode = "az"): CreditCard[] {
  const indexed = cards.map((card, index) => ({ card, index }));
  if (mode === "az") {
    return indexed
      .sort(
        (a, b) =>
          a.card.issuer.name.localeCompare(b.card.issuer.name, "en", { sensitivity: "base" }) ||
          a.card.name.localeCompare(b.card.name, "en", { sensitivity: "base" }) ||
          a.index - b.index,
      )
      .map((entry) => entry.card);
  }

  const type = mode === "annual-fee-asc" ? "annual_fee" : "joining_fee";
  return indexed
    .map((entry) => ({ ...entry, amount: parseInrAmount(firstFactValue(entry.card, type))?.max ?? null }))
    .sort((a, b) => {
      if (a.amount === null && b.amount === null) return a.index - b.index;
      if (a.amount === null) return 1;
      if (b.amount === null) return -1;
      return a.amount - b.amount || a.index - b.index;
    })
    .map((entry) => entry.card);
}

export interface NeedEntry {
  slug: string;
  label: string;
  criterion: string;
  count: number;
}

const NEED_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function bestForTags(card: CreditCard): CreditCardNeed[] {
  if (!Array.isArray(card?.editorial?.best_for)) return [];
  return card.editorial.best_for.filter(
    (need): need is CreditCardNeed =>
      Boolean(need) &&
      NEED_SLUG_RE.test(need.slug) &&
      typeof need.label === "string" &&
      need.label.length > 0 &&
      typeof need.criterion === "string",
  );
}

/** Needs are authored only; no keyword, payout or card fact can create one. */
export function needsIndex(cards: CreditCard[]): NeedEntry[] {
  const index = new Map<string, NeedEntry>();
  for (const card of cards) {
    const seen = new Set<string>();
    for (const need of bestForTags(card)) {
      if (seen.has(need.slug)) continue;
      seen.add(need.slug);
      const existing = index.get(need.slug);
      if (existing) existing.count += 1;
      else index.set(need.slug, { slug: need.slug, label: need.label, criterion: need.criterion, count: 1 });
    }
  }
  return [...index.values()].sort(
    (a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base" }) || a.slug.localeCompare(b.slug),
  );
}

export function cardsForNeed(cards: CreditCard[], slug: string): CreditCard[] {
  return sortCards(
    cards.filter((card) => bestForTags(card).some((need) => need.slug === slug)),
  );
}

export function needFor(cards: CreditCard[], slug: string): NeedEntry | null {
  return needsIndex(cards).find((need) => need.slug === slug) ?? null;
}

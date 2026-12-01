/**
 * Pure helpers for the publication-safe credit-card DTOs. Nothing here holds a
 * tracking URL or a second copy of the publication rules: `publication` is
 * computed once by the backend and merely interpreted on the client.
 *
 * All additive fields are optional so an older API response keeps rendering.
 */

export type CreditCardFactType =
  | "annual_fee"
  | "reward_rate"
  | "lounge_access"
  | "fuel_benefits"
  | "welcome_benefit";

/** Kept for the existing metadata description and compact fact rendering. */
export const FACT_ORDER: CreditCardFactType[] = [
  "annual_fee",
  "reward_rate",
  "lounge_access",
  "fuel_benefits",
  "welcome_benefit",
];

export const FACT_LABELS: Record<string, string> = {
  annual_fee: "Annual fee",
  fee_waiver: "Fee waiver",
  interest_rate: "Interest rate",
  minimum_income: "Minimum income",
  minimum_age: "Minimum age",
  network: "Network",
  reward_rate: "Reward rate",
  lounge_access: "Lounge access",
  fuel_benefits: "Fuel benefits",
  fuel_surcharge: "Fuel surcharge",
  welcome_benefit: "Welcome benefit",
};

export const FACT_GROUPS = [
  { id: "costs", label: "Costs", fact_types: ["annual_fee"] },
  {
    id: "benefits",
    label: "Benefits",
    fact_types: ["reward_rate", "lounge_access", "fuel_benefits", "welcome_benefit"],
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
}

export interface CreditCardFact {
  fact_type: string;
  value: string;
  source_url: string | null;
  source_type: "issuer-official" | "mitc" | null;
  verified_at: string | null;
  updated_at?: string | null;
}

export interface CreditCardImage {
  status: string;
  asset_640_path: string | null;
  asset_320_path: string | null;
  width: number | null;
  height: number | null;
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

/** A compact description assembled only from facts that actually exist. */
export function cardDescription(card: CreditCard, max = 158): string | null {
  const parts = orderedFacts(card).map((fact) => {
    const label = FACT_LABELS[fact.fact_type] ?? humanisedFactLabel(fact.fact_type);
    return `${label}: ${fact.value}`;
  });
  const text = parts.join(". ");
  if (!text) return null;
  if (text.length <= max) return `${text}.`;
  const clipped = text.slice(0, max - 1);
  const boundary = clipped.lastIndexOf(". ");
  return `${boundary > 0 ? clipped.slice(0, boundary) : clipped}.`;
}

/** One readable, on-page sentence. No field is named unless its fact exists. */
export function summarySentence(card: CreditCard): string | null {
  const pieces = orderedFacts(card).slice(0, 3).map((fact) => {
    const label = FACT_LABELS[fact.fact_type] ?? humanisedFactLabel(fact.fact_type);
    return `${label} ${fact.value}`;
  });
  if (!pieces.length) return null;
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

const KEY_NUMBER_TYPES: CreditCardFactType[] = ["annual_fee", "reward_rate", "lounge_access", "fuel_benefits", "welcome_benefit"];
const KEY_NUMBER_LABELS: Record<string, string> = {
  annual_fee: "Annual fee",
};

/** Up to three verified identity numbers; missing facts render as nothing. */
export function keyNumbers(card: CreditCard): KeyNumber[] {
  const facts = factsOf(card);
  return KEY_NUMBER_TYPES.flatMap((type) => {
    const fact = facts.find((item) => item?.fact_type === type && typeof item.value === "string");
    return fact ? [{ label: KEY_NUMBER_LABELS[type], value: fact.value, fact_type: type }] : [];
  }).slice(0, 5);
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

export type CardSortMode = "az";

export const CARD_SORT_MODES: { mode: CardSortMode; label: string; query: string | null }[] = [
  { mode: "az", label: "A–Z", query: null },
];

export function parseCardSort(value: string | string[] | undefined): CardSortMode {
  const raw = Array.isArray(value) ? value[0] : value;
  return CARD_SORT_MODES.find((item) => item.query === raw)?.mode ?? "az";
}


/** Stable sorting over verified numeric facts; unknown values always sort last. */
export function sortCards(cards: CreditCard[]): CreditCard[] {
  return [...cards].sort(
    (a, b) =>
      a.issuer.name.localeCompare(b.issuer.name, "en", { sensitivity: "base" }) ||
      a.name.localeCompare(b.name, "en", { sensitivity: "base" }),
  );
}




/** Needs are authored only; no keyword, payout or card fact can create one. */


export function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function groupByIssuer(cards: CreditCard[]): [string, CreditCard[]][] {
  const m = new Map<string, CreditCard[]>();
  for (const c of sortCards(cards)) {
    const k = c.issuer.name;
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(c);
  }
  return [...m];
}

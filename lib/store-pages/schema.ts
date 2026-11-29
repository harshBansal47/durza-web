import { z } from "zod";

/**
 * Store pages — editorial records in the database, rendered by one of four templates.
 * There are no JSON document files: this Zod schema is the shared contract for
 * the validated StorePage reconstructed from `editorial_contents` rows.
 *
 * What lives here: the *editorial* layer of a store page (hero copy, guide blocks, FAQs,
 * curated links, design hints). What does NOT live here: live offers, coupons, counts and
 * verification stats — those keep coming from the API (`getStoreDestination`) so a page can
 * never claim an offer the backend doesn't have.
 *
 * Every outbound link is stored as the exact `/go/{slug}?src=…` string the site emits today
 * (byte-exact, same rule as the content migration), plus its parsed `src` for convenience.
 */

export const storeTemplates = ["basic", "luxury", "guide", "showcase"] as const;
export type StoreTemplate = (typeof storeTemplates)[number];

export const storePageStatuses = ["draft", "published", "archived"] as const;

export const ctaViaSchema = z.enum(["go", "vcommission", "admitad-out", "direct"]);

export const ctaSchema = z.object({
  label: z.string().min(1).max(200),
  /**
   * `via: "go"`          → `/go/{slug}?src=…` (backend-tracked redirect). `href` is the exact emitted string.
   * `via: "vcommission"` → vCommission deep link; `href` is the MERCHANT URL to deep-link to.
   * `via: "admitad-out"` → `/out?program=…&ulp=…` Admitad deep link; `href` is the MERCHANT URL.
   * `via: "direct"`      → emitted as-is (e.g. Amazon Associates URL).
   * no `via`             → internal path or in-page anchor, emitted as-is.
   */
  href: z.string().min(1).max(1200),
  via: ctaViaSchema.optional(),
  /** `src` tag parsed from a `/go/…?src=` href. */
  src: z.string().max(160).optional(),
  /** vCommission brand key (see data/vcommission-campaigns.ts). */
  brand: z.string().max(80).optional(),
  /** Admitad program id for `admitad-out`. */
  program: z.string().max(40).optional(),
  /** Per-placement tag: vCommission `p1` / Admitad `src`. */
  sub: z.string().max(160).optional(),
  /**
   * Use the first live API offer's tracked deep link when one exists; the CTA
   * above is the fallback. Keeps `link(topOffer.targetUrl, topOffer.subId)`
   * semantics without storing live offer data in the document.
   */
  liveOffer: z.boolean().optional(),
});
export type Cta = z.infer<typeof ctaSchema>;

export const imageSchema = z.object({
  src: z.string().min(1).max(600),
  alt: z.string().max(300).default(""),
});
export type StoreImage = z.infer<typeof imageSchema>;

const specSchema = z.object({ label: z.string(), value: z.string() });

// ---- blocks ------------------------------------------------------------------

const matcherOption = z.object({
  id: z.string(),
  label: z.string(),
  headline: z.string().optional(),
  name: z.string().optional(),
  detail: z.string().optional(),
  bullets: z.array(z.string()).optional(),
  note: z.string().optional(),
  image: imageSchema.optional(),
  cta: ctaSchema.optional(),
});

const lineupItem = z.object({
  title: z.string(),
  badge: z.string().optional(),
  copy: z.string().optional(),
  image: imageSchema.optional(),
  cta: ctaSchema.optional(),
  /** Free-form extra facts for the card (price, MRP, specs …). */
  meta: z.record(z.string(), z.string()).optional(),
});

const dealItem = z.object({
  name: z.string(),
  model: z.string().optional(),
  image: imageSchema.optional(),
  price: z.string().optional(),
  mrp: z.string().optional(),
  savings: z.string().optional(),
  code: z.string().optional(),
  offer: z.string().optional(),
  bestFor: z.string().optional(),
  verdict: z.string().optional(),
  points: z.array(z.string()).optional(),
  specs: z.array(specSchema).optional(),
  accent: z.string().optional(),
  cta: ctaSchema.optional(),
});

export const blockSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("matcher"),
    eyebrow: z.string().optional(),
    heading: z.string(),
    intro: z.string().optional(),
    chip: z.string().optional(),
    options: z.array(matcherOption).min(1),
  }),
  z.object({
    type: z.literal("lineup"),
    eyebrow: z.string().optional(),
    heading: z.string().optional(),
    intro: z.string().optional(),
    items: z.array(lineupItem).min(1),
  }),
  z.object({
    type: z.literal("dealCards"),
    eyebrow: z.string().optional(),
    heading: z.string(),
    intro: z.string().optional(),
    note: z.string().optional(),
    window: z.object({ start: z.string(), end: z.string(), label: z.string().optional() }).optional(),
    checkedLabel: z.string().optional(),
    items: z.array(dealItem).min(1),
  }),
  z.object({
    type: z.literal("comparison"),
    eyebrow: z.string().optional(),
    heading: z.string().optional(),
    intro: z.string().optional(),
    columns: z.array(z.string()).min(1),
    rows: z.array(z.array(z.string())).min(1),
  }),
  z.object({
    type: z.literal("tips"),
    eyebrow: z.string().optional(),
    heading: z.string().optional(),
    items: z.array(z.string()).min(1),
    note: z.string().optional(),
  }),
  z.object({
    type: z.literal("stack"),
    title: z.string(),
    lead: z.string().optional(),
    lines: z.array(z.object({ label: z.string(), value: z.string() })),
    total: z.string().optional(),
    saving: z.string().optional(),
    note: z.string().optional(),
  }),
  z.object({
    type: z.literal("prose"),
    eyebrow: z.string().optional(),
    heading: z.string().optional(),
    paragraphs: z.array(z.string()).min(1),
  }),
  z.object({
    type: z.literal("linkList"),
    eyebrow: z.string().optional(),
    heading: z.string().optional(),
    items: z.array(z.object({ label: z.string(), href: z.string(), description: z.string().optional() })).min(1),
  }),
  z.object({
    type: z.literal("callout"),
    tone: z.enum(["info", "caution", "verified", "disclosure"]).default("info"),
    text: z.string(),
  }),
  z.object({
    type: z.literal("cta"),
    eyebrow: z.string().optional(),
    heading: z.string().optional(),
    text: z.string().optional(),
    cta: ctaSchema,
  }),
]);
export type StoreBlock = z.infer<typeof blockSchema>;

// ---- document ----------------------------------------------------------------

export const storePageSchema = z.object({
  schemaVersion: z.literal(1),
  /** URL slug → /stores/{slug}. */
  slug: z.string().min(1).max(120),
  template: z.enum(storeTemplates),
  status: z.enum(storePageStatuses).default("published"),
  /** Set when the converter could not map something with confidence. */
  needsReview: z.boolean().default(false),

  brand: z.object({
    name: z.string().min(1),
    /** Slug the backend knows the store by (may differ from the URL slug, e.g. lenovo → lenovo-india). */
    apiSlug: z.string().min(1),
    /** Slug used in `/go/{goSlug}` links. */
    goSlug: z.string().min(1),
    domain: z.string().optional(),
    websiteUrl: z.string().optional(),
  }),

  seo: z.object({
    title: z.string().min(1).max(240),
    description: z.string().min(1).max(500),
    canonical: z.string().min(1),
  }),

  hero: z.object({
    eyebrow: z.string().optional(),
    title: z.string().min(1),
    lead: z.string().optional(),
    /** Extra framing paragraphs shown under the lead (e.g. "Context: …"). */
    context: z.array(z.string()).default([]),
    chips: z.array(z.string()).default([]),
    cta: ctaSchema.optional(),
    secondaryCta: ctaSchema.optional(),
    image: imageSchema.optional(),
    promo: z.object({ label: z.string(), start: z.string().optional(), end: z.string().optional() }).optional(),
  }),

  /** 3-ish short trust / benefit cards under the hero. */
  highlights: z
    .array(z.object({ icon: z.string().optional(), title: z.string(), body: z.string() }))
    .default([]),

  blocks: z.array(blockSchema).default([]),
  faqs: z.array(z.object({ question: z.string(), answer: z.string() })).default([]),
  /** Page-level disclaimer shown above the footer. */
  disclosure: z.string().optional(),
  faqEyebrow: z.string().optional(),
  faqNote: z.string().optional(),

  /** Sticky mobile CTA (label + exact /go href). */
  mobileCta: ctaSchema.optional(),
  /** "Explore the official store" closing CTA. */
  exploreCta: z.object({ text: z.string().optional(), cta: ctaSchema.optional() }).optional(),

  /** Curated "keep exploring" links. */
  links: z
    .array(z.object({ label: z.string(), href: z.string(), description: z.string().optional() }))
    .default([]),
  linksHeading: z.string().optional(),
  linksEyebrow: z.string().optional(),

  /** Stores with a live ledger of codes/deals ("ledger"), or a page that is guide-only ("none"). */
  live: z.object({ offers: z.enum(["ledger", "none"]).default("ledger"), heading: z.string().optional(), eyebrow: z.string().optional() }).default({ offers: "ledger" }),

  design: z
    .object({
      accent: z.string().optional(),
      /** Name of the glyph used by the matcher panel (pantry, leaf, bag …). */
      icon: z.string().optional(),
      /** SVG primitives for the matcher glyph (rendered as React elements, never raw HTML). */
      iconShapes: z.array(z.object({ tag: z.enum(["path", "ellipse", "circle", "rect", "line", "polyline", "polygon"]), attrs: z.record(z.string(), z.string()) })).optional(),
    })
    .default({}),

  /** Provenance + anything the converter saw but could not place. Never rendered. */
  legacy: z
    .object({
      family: z.string(),
      sourceFiles: z.array(z.string()),
      unmapped: z.array(z.string()).default([]),
      /** UI labels (CTA verbs, class strings) the templates generate themselves. */
      chrome: z.array(z.string()).default([]),
      notes: z.array(z.string()).default([]),
    })
    .optional(),
});
export type StorePage = z.infer<typeof storePageSchema>;
export type StorePageInput = z.input<typeof storePageSchema>;

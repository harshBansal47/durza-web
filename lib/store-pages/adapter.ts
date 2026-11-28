import { storeTemplateBlockSchema } from "@/lib/content/schema";
import type { EditorialContent, EditorialFAQ, EditorialType } from "@/lib/types";
import { storePageSchema, storePageStatuses, type StorePage } from "./schema";

/**
 * Bridge between the editorial_contents row and the validated StorePage the
 * templates consume. JSON files in data/store-pages are import/export data
 * only; this adapter is the runtime contract.
 *
 * A malformed row is a data bug: it throws in development and during a content
 * seed, but in production it is logged and skipped so one bad editorial row
 * cannot take a storefront down.
 */

const isStrict = process.env.NODE_ENV === "development" || process.env.CONTENT_SEED === "true";

function invalid(reason: string, detail?: unknown): null {
  const error = new Error(`[store-pages] invalid editorial store page: ${reason}`);
  if (isStrict) throw error;
  console.error(error.message, detail ?? "");
  return null;
}

/** Editorial slugs are always `store-${storeSlug}`, never the bare store slug. */
const EDITORIAL_SLUG = /^store-([a-z0-9][a-z0-9-]*)$/;

function editorialSlug(storeSlug: string): string {
  return `store-${storeSlug}`;
}

/** Stable provenance hash — never used for routing or content decisions. */
function checksum(value: unknown): string {
  const canonical = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(canonical);
    if (node && typeof node === "object") {
      return Object.fromEntries(
        Object.entries(node as Record<string, unknown>)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([key, item]) => [key, canonical(item)]),
      );
    }
    return node;
  };
  const text = JSON.stringify(canonical(value));
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export interface EditorialStorePageInput {
  content_type: Extract<EditorialType, "store_page">;
  slug: string;
  title: string;
  summary: string;
  seo_title: string;
  meta_description: string;
  canonical_url: string;
  status: (typeof storePageStatuses)[number];
  needs_review: boolean;
  faqs: EditorialFAQ[];
  structured_data: Record<string, unknown>;
  content_blocks: Record<string, unknown>[];
}

/** Rebuild a validated StorePage from an editorial_contents row. */
export function editorialRecordToStorePage(record: EditorialContent): StorePage | null {
  if (record?.content_type !== "store_page") return invalid("content_type must be store_page");
  const match = EDITORIAL_SLUG.exec(record.slug ?? "");
  if (!match) return invalid(`slug must be store-{storeSlug} (got ${String(record.slug)})`);
  const storeSlug = match[1]!;
  if (record.canonical_url !== `/stores/${storeSlug}`) {
    return invalid(`canonical_url must be /stores/${storeSlug} (got ${String(record.canonical_url)})`);
  }

  const blocks = (record.content_blocks ?? []).filter(
    (block) => (block as { type?: unknown })?.type === "storeTemplate",
  );
  if (blocks.length !== 1) {
    return invalid(`expected exactly one storeTemplate block (got ${blocks.length})`);
  }
  const block = storeTemplateBlockSchema.safeParse(blocks[0]);
  if (!block.success) return invalid("storeTemplate block failed validation", block.error.issues.slice(0, 3));

  // The backend accepts in_review rows, but StorePage has no such published
  // state: treat one as an unreviewed draft rather than rendering it as live.
  const status = record.status === "in_review" ? "draft" : record.status;
  if (!storePageStatuses.includes(status as (typeof storePageStatuses)[number])) {
    return invalid(`unsupported editorial status ${String(record.status)}`);
  }

  const faqs = [...(record.faqs ?? [])]
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((faq) => ({ question: faq.question, answer: faq.answer }));

  const candidate = {
    schemaVersion: block.data.schemaVersion,
    slug: storeSlug,
    template: block.data.template,
    status,
    needsReview: record.needs_review ?? false,
    brand: block.data.brand,
    seo: {
      title: record.seo_title ?? "",
      description: record.meta_description ?? record.summary ?? "",
      canonical: record.canonical_url,
    },
    hero: { ...block.data.hero, title: record.title },
    highlights: block.data.highlights,
    blocks: block.data.blocks,
    faqs,
    ...(block.data.faqEyebrow !== undefined ? { faqEyebrow: block.data.faqEyebrow } : {}),
    ...(block.data.faqNote !== undefined ? { faqNote: block.data.faqNote } : {}),
    ...(block.data.disclosure !== undefined ? { disclosure: block.data.disclosure } : {}),
    ...(block.data.mobileCta !== undefined ? { mobileCta: block.data.mobileCta } : {}),
    ...(block.data.exploreCta !== undefined ? { exploreCta: block.data.exploreCta } : {}),
    links: block.data.links,
    ...(block.data.linksHeading !== undefined ? { linksHeading: block.data.linksHeading } : {}),
    ...(block.data.linksEyebrow !== undefined ? { linksEyebrow: block.data.linksEyebrow } : {}),
    live: block.data.live,
    design: block.data.design,
    ...(block.data.legacy !== undefined ? { legacy: block.data.legacy } : {}),
  };

  const parsed = storePageSchema.safeParse(candidate);
  if (!parsed.success) return invalid("reconstructed StorePage failed validation", parsed.error.issues.slice(0, 3));
  return parsed.data;
}

/**
 * Convert an import/export JSON document into the editorial row payload.
 * Operational data (offers, stats, verification, destinations) is never part
 * of this payload — only the typed storeTemplate block and editorial columns.
 */
export function storePageToEditorialInput(page: StorePage): EditorialStorePageInput | null {
  const parsed = storePageSchema.safeParse(page);
  if (!parsed.success) return invalid("StorePage failed validation", parsed.error.issues.slice(0, 3));
  const source = parsed.data;
  if (source.seo.canonical !== `/stores/${source.slug}`) {
    return invalid(`canonical must be /stores/${source.slug} (got ${source.seo.canonical})`);
  }

  const hero: Record<string, unknown> = { ...source.hero };
  delete hero.title; // lives only in the editorial row's `title` column
  const block = {
    type: "storeTemplate",
    schemaVersion: 1,
    template: source.template,
    brand: source.brand,
    hero,
    highlights: source.highlights,
    blocks: source.blocks,
    ...(source.faqEyebrow !== undefined ? { faqEyebrow: source.faqEyebrow } : {}),
    ...(source.faqNote !== undefined ? { faqNote: source.faqNote } : {}),
    ...(source.disclosure !== undefined ? { disclosure: source.disclosure } : {}),
    ...(source.mobileCta !== undefined ? { mobileCta: source.mobileCta } : {}),
    ...(source.exploreCta !== undefined ? { exploreCta: source.exploreCta } : {}),
    links: source.links,
    ...(source.linksHeading !== undefined ? { linksHeading: source.linksHeading } : {}),
    ...(source.linksEyebrow !== undefined ? { linksEyebrow: source.linksEyebrow } : {}),
    live: source.live,
    design: source.design,
    ...(source.legacy !== undefined ? { legacy: source.legacy } : {}),
  };
  const validatedBlock = storeTemplateBlockSchema.safeParse(block);
  if (!validatedBlock.success) {
    return invalid("storeTemplate block failed validation", validatedBlock.error.issues.slice(0, 3));
  }

  return {
    content_type: "store_page",
    slug: editorialSlug(source.slug),
    title: source.hero.title,
    summary: source.seo.description,
    seo_title: source.seo.title,
    meta_description: source.seo.description,
    canonical_url: source.seo.canonical,
    status: source.status,
    needs_review: source.needsReview,
    faqs: source.faqs.map((faq, index) => ({ ...faq, sort_order: index })),
    structured_data: {
      storePageImport: {
        checksum: checksum(source),
        source: `data/store-pages/${source.slug}.json`,
        originalSlug: source.slug,
        originalStatus: source.status,
        originalNeedsReview: source.needsReview,
      },
    },
    content_blocks: [validatedBlock.data],
  };
}

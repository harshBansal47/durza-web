import { GO_REL, storeGoHref } from "@/lib/go";
import { getAffiliateLink, getAmazonProductLink, type AffiliateBrand } from "@/lib/affiliate";
import type { StoreOfferCard } from "@/lib/store-offers";
import type { TrustStatsProps } from "@/components/store/TrustStats";
import type { Cta, StorePage } from "@/lib/store-pages/schema";

/** Live, API-sourced data every template receives next to the static JSON document. */
export interface StoreLive {
  offers: StoreOfferCard[];
  stats: TrustStatsProps;
  /** Store logo (see storeLogoUrl). Stores have no real hero photography. */
  heroImageUrl?: string | null;
  offerCount?: number | null;
  /** Admitad CPS link: when present, EVERY outbound link on the page must use it. */
  forcedStoreHref?: string | null;
}

export type Variant = "luxury" | "guide" | "showcase";

/**
 * Amazon product links are a render-time mechanism, never stored data.
 * `https://link.amazon/{ASIN}` is an editorial token; a hard-coded Amazon.in
 * URL carrying `tag`/`linkId` is an already-resolved affiliate URL. Both are
 * rebuilt through `getAmazonProductLink` so the live Associates tag and the
 * per-placement `ascsubtag` are always current.
 */
const AMAZON_TOKEN = /^https:\/\/link\.amazon\/([A-Za-z0-9]{8,12})\/?$/i;
const AMAZON_ASIN_PATH = /\/(?:dp|gp\/product)\/([A-Za-z0-9]{8,12})(?:[/?]|$)/i;
const AMAZON_TRACKING_PARAMS = ["tag", "linkId", "linkCode", "ascsubtag"];
export const AMAZON_DEFAULT_PLACEMENT = "store_page";

export function resolveAmazonHref(href: string, subId?: string): string {
  const placement = subId || AMAZON_DEFAULT_PLACEMENT;
  const token = AMAZON_TOKEN.exec(href)?.[1];
  if (token) return getAmazonProductLink(token, placement);
  try {
    const url = new URL(href);
    if (url.hostname !== "amazon.in" && url.hostname !== "www.amazon.in") return href;
    if (!AMAZON_TRACKING_PARAMS.some((key) => url.searchParams.has(key))) return href;
    const asin = AMAZON_ASIN_PATH.exec(url.pathname)?.[1];
    if (!asin) return href;
    return getAmazonProductLink(asin, placement);
  } catch {
    return href;
  }
}

/**
 * Resolve a CTA to the exact href the original hand-built page emitted.
 * The Admitad "forced" CPS link (when the API provides one) overrides /go and vCommission links,
 * but not Admitad `/out` deep links, matching the existing store pages.
 */
export function ctaHref(
  page: StorePage,
  cta: Cta,
  forced?: string | null,
  offers?: StoreOfferCard[],
): string {
  const href = resolveAmazonHref(cta.href, cta.sub);
  if (cta.liveOffer && offers?.length) {
    const offer = offers[0]!;
    return getAffiliateLink(
      (cta.brand ?? page.brand.goSlug) as AffiliateBrand,
      offer.targetUrl,
      offer.subId,
      forced,
    );
  }
  switch (cta.via) {
    case "vcommission":
      return getAffiliateLink((cta.brand ?? page.brand.goSlug) as AffiliateBrand, href, cta.sub ?? "store_page", forced);
    case "admitad-out":
      return `/out?program=${encodeURIComponent(cta.program ?? "")}&ulp=${encodeURIComponent(href)}&src=${encodeURIComponent(cta.sub ?? "store-page")}`;
    case "direct":
      return href;
    default:
      return cta.src && href.startsWith("/go/") ? storeGoHref(page.brand.goSlug, cta.src, forced ?? undefined) : href;
  }
}

/** target/rel for outbound links. Internal links and in-page anchors get nothing. */
export function outbound(href: string): { target?: "_blank"; rel?: string } {
  return href.startsWith("/go/") || href.startsWith("/out?") || /^https?:\/\//.test(href) ? { target: "_blank", rel: GO_REL } : {};
}

export function monogram(name: string): string {
  const w = name.replace(/[^a-zA-Z0-9 &]/g, " ").trim().split(/\s+/).filter(Boolean);
  return (w.slice(0, 2).map((x) => x[0]!.toUpperCase()).join("") || name.slice(0, 2).toUpperCase()).replace("&", "");
}

/** Split a "A · B · C" chip string. */
export const splitChips = (s?: string): string[] => (s ? s.split(/\s*[·•|]\s*/).map((x) => x.trim()).filter(Boolean) : []);

/** Asia/Kolkata has a fixed +05:30 offset, so date-only boundaries need no DST lookup. */
const IST_OFFSET_MS = (5 * 60 + 30) * 60_000;
const DAY_MS = 24 * 60 * 60_000;
const YYYY_MM_DD = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Midnight at the start of a YYYY-MM-DD day in Asia/Kolkata, as a UTC epoch. */
function istDayStart(value: string): number | null {
  const m = YYYY_MM_DD.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const midnightUtc = Date.UTC(year, month - 1, day);
  const parsed = new Date(midnightUtc);
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return null;
  return midnightUtc - IST_OFFSET_MS;
}

/** Date-only display in the same timezone as the promo window boundaries. */
export function formatIstDate(value: string): string {
  const ms = istDayStart(value);
  if (ms === null) return value;
  return new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** Promo windows are DATA: the template decides live/ended, a page can never advertise a dead deal. */
export function windowState(w: { start?: string; end?: string } | undefined, now = Date.now()): "live" | "upcoming" | "ended" | "none" {
  if (!w || (!w.start && !w.end)) return "none";
  const start = w.start ? istDayStart(w.start) : null;
  const end = w.end ? istDayStart(w.end) : null;
  if ((w.start && start === null) || (w.end && end === null)) return "none";
  const startMs = start ?? -Infinity;
  const endMs = end === null ? Infinity : end + DAY_MS - 1;
  return now < startMs ? "upcoming" : now > endMs ? "ended" : "live";
}

export const formatInr = (v?: string) => v ?? "";

export const ACCENTS: Record<string, string> = {
  blue: "#2563eb", red: "#dc2626", green: "#16a34a", emerald: "#059669", violet: "#7c3aed",
  orange: "#ea580c", amber: "#d97706", pink: "#db2777", slate: "#475569",
};

/** Per-variant class tokens. Kept in one place so the three templates stay coherent. */
export const THEME = {
  luxury: {
    eyebrow: "font-serif text-[11px] font-medium uppercase tracking-[0.32em] text-[#9a7b2f]",
    h2: "mt-3 font-serif text-3xl font-medium leading-tight tracking-tight text-[#1c1917] sm:text-[2.6rem]",
    intro: "mt-4 max-w-2xl font-serif text-[17px] italic leading-relaxed text-[#6b625a]",
    body: "text-[15px] leading-7 text-[#57504a]",
    card: "rounded-[1.75rem] border border-[#e7decf] bg-[#fffdf9]",
    btn: "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1c1917] px-7 text-sm font-medium tracking-wide text-[#faf7f2] transition hover:bg-[#3b342e]",
    btnGhost: "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#d9ccb5] px-7 text-sm font-medium tracking-wide text-[#1c1917] transition hover:bg-[#f3ece0]",
    chip: "rounded-full border border-[#e1d6c2] bg-[#fbf6ec] px-3.5 py-1.5 text-xs tracking-wide text-[#6b5d3f]",
    tabOn: "border-[#1c1917] bg-[#1c1917] text-[#faf7f2]",
    tabOff: "border-[#e1d6c2] text-[#57504a] hover:border-[#b8922e]",
    mark: "bg-[#b8922e]",
    section: "mt-20",
  },
  guide: {
    eyebrow: "font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--sp-accent)]",
    h2: "mt-2 font-serif text-3xl font-extrabold leading-tight text-ink sm:text-4xl",
    intro: "mt-3 max-w-3xl text-base leading-relaxed text-ink-soft",
    body: "text-[15px] leading-7 text-ink-soft",
    card: "rounded-2xl border border-ledger-line bg-white shadow-sm",
    btn: "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[var(--sp-accent)] px-6 text-sm font-bold text-white shadow-sm transition hover:brightness-110",
    btnGhost: "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-ledger-line bg-white px-6 text-sm font-semibold text-ink transition hover:bg-paper-alt",
    chip: "rounded-full border border-ledger-line bg-white px-3 py-1 text-xs font-semibold text-ink-soft",
    tabOn: "border-ink bg-ink text-white",
    tabOff: "border-ledger-line bg-white text-ink hover:bg-paper-alt",
    mark: "bg-[var(--sp-accent)]",
    section: "mt-16",
  },
  showcase: {
    eyebrow: "font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--sp-accent)]",
    h2: "mt-1 font-serif text-2xl font-extrabold leading-tight text-ink sm:text-3xl",
    intro: "mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft",
    body: "text-sm leading-6 text-ink-soft",
    card: "rounded-2xl border border-ledger-line bg-white",
    btn: "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-bold text-white transition hover:bg-ink-hover",
    btnGhost: "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-ledger-line bg-white px-5 text-sm font-semibold text-ink transition hover:bg-paper-alt",
    chip: "rounded-full border border-ledger-line bg-paper-alt px-3 py-1 text-xs font-medium text-ink-soft",
    tabOn: "border-[var(--sp-accent)] bg-[var(--sp-accent)] text-white",
    tabOff: "border-ledger-line bg-white text-ink hover:bg-paper-alt",
    mark: "bg-[var(--sp-accent)]",
    section: "mt-10",
  },
} as const;

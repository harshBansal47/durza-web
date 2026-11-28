import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import FaqSection from "@/components/store/FaqSection";
import AffiliateDisclosure from "@/components/store/AffiliateDisclosure";
import LiveOffersSection from "@/components/store/LiveOffersSection";
import { RecordView } from "@/components/Analytics";
import { storeGoHref } from "@/lib/go";
import type { StorePage } from "@/lib/store-pages/schema";
import { BlockList } from "./Blocks";
import { ctaHref, monogram, outbound, THEME, type StoreLive, type Variant } from "./util";

export interface TemplateProps { page: StorePage; live: StoreLive }

/** "Brand — tagline" → big brand line + softer tagline, while keeping ONE h1 for SEO. */
export function splitTitle(title: string): [string, string | null] {
  const m = /^(.{2,60}?)\s[—–]\s(.+)$/.exec(title);
  return m ? [m[1]!, m[2]!] : [title, null];
}

export function primaryHref(page: StorePage, live: StoreLive): string {
  return page.hero.cta ? ctaHref(page, page.hero.cta, live.forcedStoreHref, live.offers) : storeGoHref(page.brand.goSlug, "store-page", live.forcedStoreHref ?? undefined);
}

export function Logo({ page, live, size = 56, className = "" }: { page: StorePage; live: StoreLive; size?: number; className?: string }) {
  return live.heroImageUrl ? (
    <Image src={live.heroImageUrl} alt={`${page.brand.name} logo`} width={size} height={size} className={`rounded-xl bg-white object-contain p-1.5 ${className}`} style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden="true" className={`flex items-center justify-center rounded-xl bg-ink font-serif font-bold text-white ${className}`} style={{ width: size, height: size, fontSize: size * 0.38 }}>{monogram(page.brand.name)}</span>
  );
}

export function StickyCta({ page, live, tone }: { page: StorePage; live: StoreLive; tone: Variant }) {
  const href = page.mobileCta ? ctaHref(page, page.mobileCta, live.forcedStoreHref, live.offers) : storeGoHref(page.brand.goSlug, "mobile-sticky", live.forcedStoreHref ?? undefined);
  const lux = tone === "luxury";
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ledger-line bg-white/95 px-4 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur md:hidden">
      <a href={href} {...outbound(href)} className={`mx-auto flex max-w-lg items-center justify-between gap-3 rounded-xl px-4 py-3 text-white ${lux ? "bg-[#1c1917]" : "bg-ink"}`}>
        <span className="min-w-0">
          <span className={`block text-[10px] font-bold uppercase tracking-wider ${lux ? "text-[#d9b45b]" : "text-emerald-400"}`}>Official store</span>
          <span className="block truncate text-xs font-semibold">{page.mobileCta?.label ?? `Shop ${page.brand.name}`}</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xs font-bold">Shop <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></span>
      </a>
    </div>
  );
}

/** Everything that follows the template-specific blocks: links, live offers, closing CTA, FAQ, disclosure. */
export function Tail({ page, live, variant, offersBefore = false }: TemplateProps & { variant: Variant; offersBefore?: boolean }) {
  const t = THEME[variant];
  const domain = page.brand.domain ?? page.brand.name;
  const ctx = { page, live, variant };
  return (
    <>
      {page.links.length > 0 && (
        <BlockList ctx={ctx} blocks={[{ type: "linkList", eyebrow: page.linksEyebrow, heading: page.linksHeading, items: page.links }]} />
      )}
      {page.live.offers === "ledger" && !offersBefore && <LiveOffersSection offers={live.offers} storeSlug={page.brand.goSlug} domain={domain} />}
      {page.exploreCta?.cta && (
        <BlockList ctx={ctx} blocks={[{ type: "cta", heading: `Ready to shop at ${page.brand.name}?`, text: page.exploreCta.text, cta: page.exploreCta.cta }]} />
      )}
      {page.faqs.length > 0 && (
        <section className={t.section}>
          {page.faqNote && <p className="mb-2 max-w-3xl text-sm text-ink-soft">{page.faqNote}</p>}
          <FaqSection eyebrow={page.faqEyebrow ?? `${page.brand.name} FAQs`} items={page.faqs} />
        </section>
      )}
      <div className="mt-10"><AffiliateDisclosure /></div>
      {page.disclosure && <p className="mt-3 text-xs leading-5 text-ink-soft">{page.disclosure}</p>}
    </>
  );
}

export { RecordView };

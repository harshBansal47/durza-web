import { ArrowUpRight, ShieldCheck } from "lucide-react";
import LiveOffersSection from "@/components/store/LiveOffersSection";
import TrustStats from "@/components/store/TrustStats";
import { BlockList } from "./Blocks";
import { Logo, RecordView, StickyCta, Tail, primaryHref, type TemplateProps } from "./shared";
import { THEME, outbound } from "./util";

/** Showcase: commerce-first. Compact hero, live offers immediately visible, short guidance below. */
export default function ShowcaseTemplate({ page, live }: TemplateProps) {
  const t = THEME.showcase;
  const href = primaryHref(page, live);
  const ctx = { page, live, variant: "showcase" as const };
  const domain = page.brand.domain ?? page.brand.name;
  const accent = page.design.accent ?? "#ea580c";
  const count = live.offerCount ?? live.offers.length;

  return (
    <div style={{ ["--sp-accent" as string]: accent }} className="mx-auto max-w-6xl px-4 pb-28 pt-4 sm:px-6 md:pb-16 lg:px-8">
      <RecordView storeSlug={page.brand.apiSlug} />

      <section className="relative overflow-hidden rounded-3xl border border-ledger-line bg-white">
        <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5" style={{ background: accent }} />
        <div className="grid gap-6 p-6 pl-8 sm:p-10 sm:pl-12 lg:grid-cols-[auto_1fr] lg:items-center">
          <Logo page={page} live={live} size={88} className="border border-ledger-line shadow-sm" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className={t.eyebrow}>{page.hero.eyebrow ?? "Official store guide"}</p>
              {count > 0 && <span className="inline-flex items-center gap-1.5 rounded-full bg-verified-soft px-2.5 py-0.5 text-[11px] font-bold text-verified-ink"><ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />{count} live offer{count === 1 ? "" : "s"}</span>}
            </div>
            <h1 className="mt-2 font-serif text-3xl font-extrabold leading-tight text-ink sm:text-4xl">{page.hero.title}</h1>
            {page.hero.lead && <p className="mt-3 max-w-3xl text-base leading-relaxed text-ink-soft">{page.hero.lead}</p>}
            {page.hero.context.map((c) => <p key={c} className="mt-2 max-w-3xl text-sm leading-6 text-ink-soft/90">{c}</p>)}
            {page.highlights.length > 0 && (
              <ul className="mt-4 grid gap-2 sm:grid-cols-3">
                {page.highlights.map((h) => <li key={h.title} className="rounded-xl bg-paper-alt px-3 py-2"><p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">{h.title}</p><p className="text-sm font-semibold text-ink">{h.body}</p></li>)}
              </ul>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a href={href} {...outbound(href)} className={t.btn}>{page.hero.cta?.label ?? `Shop ${page.brand.name}`} <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></a>
              <span className="text-xs text-ink-soft">Opens the official store via a tracked link.</span>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-4"><TrustStats {...live.stats} /></div>
      {page.live.offers === "ledger" && (live.offers.length > 0
        ? <LiveOffersSection offers={live.offers} storeSlug={page.brand.goSlug} domain={domain} />
        : (
          <section className="mt-8 rounded-2xl border border-dashed border-ledger-line bg-white p-5 text-sm text-ink-soft" aria-label="Offers">
            <p><span className="font-semibold text-ink">No verified codes right now.</span> Offers refresh weekly: open the official store to see today&apos;s deals at checkout. Commission is disclosed on all outbound links.</p>
            <a href={href} {...outbound(href)} className="mt-3 inline-flex items-center gap-1.5 font-semibold text-ink underline underline-offset-4">Go to {domain} <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></a>
          </section>
        ))}
      <BlockList blocks={page.blocks} ctx={ctx} />
      <Tail page={page} live={live} variant="showcase" offersBefore />
      <StickyCta page={page} live={live} tone="showcase" />
    </div>
  );
}

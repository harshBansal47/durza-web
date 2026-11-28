import Image from "next/image";
import { ArrowUpRight, BadgeCheck, CreditCard, Home, ShieldCheck, Sparkles, Truck, Wrench, Zap } from "lucide-react";
import TrustStats from "@/components/store/TrustStats";
import { BlockList } from "./Blocks";
import { RecordView, StickyCta, Tail, primaryHref, type TemplateProps } from "./shared";
import { THEME, ctaHref, outbound, windowState } from "./util";

const ICONS: Record<string, typeof Zap> = { shield: ShieldCheck, truck: Truck, wrench: Wrench, "credit-card": CreditCard, zap: Zap, home: Home, "badge-check": BadgeCheck, sparkles: Sparkles };

/** Guide: descriptive buying guide. Dark hero, promo window as data, deal cards, matcher, comparison tables. */
export default function GuideTemplate({ page, live }: TemplateProps) {
  const t = THEME.guide;
  const href = primaryHref(page, live);
  const promo = page.hero.promo; const state = windowState(promo);
  const chips = page.hero.chips;
  const second = page.hero.secondaryCta;
  const ctx = { page, live, variant: "guide" as const };
  const accent = page.design.accent ?? "#ea580c";
  const hasDeals = page.blocks.some((b) => b.type === "dealCards");

  return (
    <div style={{ ["--sp-accent" as string]: accent }} className="mx-auto max-w-6xl px-4 pb-28 pt-4 sm:px-6 md:pb-16 lg:px-8">
      <RecordView storeSlug={page.brand.apiSlug} />

      <section className="relative overflow-hidden rounded-[2rem] bg-[#0b1020] text-white">
        <div aria-hidden="true" className="absolute -right-24 -top-32 h-96 w-96 rounded-full opacity-40 blur-3xl" style={{ background: accent }} />
        <div aria-hidden="true" className="absolute -bottom-40 -left-24 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative grid gap-10 px-6 py-12 sm:px-12 sm:py-16 lg:grid-cols-[1.3fr_0.7fr] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {page.hero.eyebrow && <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80">{page.hero.eyebrow}</span>}
              {promo && state !== "none" && (
                <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${state === "ended" ? "bg-red-500/20 text-red-200" : "bg-emerald-400/15 text-emerald-200"}`}>
                  {state === "ended" ? "Promo ended" : state === "upcoming" ? "Starts soon" : "Live now"} · {promo.label}{promo.end ? ` · until ${new Date(promo.end).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : ""}
                </span>
              )}
            </div>
            <h1 className="mt-5 font-serif text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">{page.hero.title}</h1>
            {page.hero.lead && <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/75 sm:text-lg">{page.hero.lead}</p>}
            {page.hero.context.map((c) => <p key={c} className="mt-3 max-w-2xl text-sm leading-6 text-white/60">{c}</p>)}
            {chips.length > 0 && <ul className="mt-5 flex flex-wrap gap-2">{chips.map((c) => <li key={c} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/85"><BadgeCheck aria-hidden="true" className="h-3.5 w-3.5 text-emerald-300" />{c}</li>)}</ul>}
            <div className="mt-8 flex flex-wrap gap-3">
              {hasDeals && page.hero.cta?.href === "#deals"
                ? <a href="#deals" className={t.btn}>{page.hero.cta.label}</a>
                : <a href={href} {...outbound(href)} className={t.btn}>{page.hero.cta?.label ?? `Shop ${page.brand.name}`} <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></a>}
              {second && (() => { const h = ctaHref(page, second, live.forcedStoreHref); return <a href={h} {...outbound(h)} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 px-6 text-sm font-semibold text-white transition hover:bg-white/10">{second.label}</a>; })()}
            </div>
          </div>

          {page.highlights.length > 0 ? (
            <ul className="grid gap-3">
              {page.highlights.slice(0, 4).map((h, i) => {
                const Icon = ICONS[h.icon ?? ""] ?? [ShieldCheck, CreditCard, Sparkles, BadgeCheck][i % 4]!;
                return (
                  <li key={h.title} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `${accent}33`, color: "#fff" }}><Icon aria-hidden="true" className="h-5 w-5" /></span>
                    <span><span className="block text-sm font-bold text-white">{h.title}</span><span className="mt-0.5 block text-xs leading-5 text-white/65">{h.body}</span></span>
                  </li>
                );
              })}
            </ul>
          ) : page.hero.image ? (
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10"><Image src={page.hero.image.src} alt={page.hero.image.alt} fill sizes="40vw" className="object-cover" /></div>
          ) : null}
        </div>
      </section>

      <div className="mt-6"><TrustStats {...live.stats} /></div>
      <BlockList blocks={page.blocks} ctx={ctx} />
      <Tail page={page} live={live} variant="guide" />
      <StickyCta page={page} live={live} tone="guide" />
    </div>
  );
}

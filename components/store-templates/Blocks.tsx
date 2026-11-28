import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check, Info, ShieldCheck, TriangleAlert } from "lucide-react";
import type { StoreBlock, StorePage } from "@/lib/store-pages/schema";
import MatcherBlock from "./MatcherBlock";
import CodeButton from "./CodeButton";
import { ACCENTS, THEME, ctaHref, outbound, resolveAmazonHref, windowState, type StoreLive, type Variant } from "./util";

type B<T extends StoreBlock["type"]> = Extract<StoreBlock, { type: T }>;
interface Ctx { page: StorePage; live: StoreLive; variant: Variant }

const Out = ({ href, className, children }: { href: string; className: string; children: React.ReactNode }) => (
  <a href={href} {...outbound(href)} className={className}>{children}</a>
);

function Head({ v, eyebrow, heading, intro, id }: { v: Variant; eyebrow?: string; heading?: string; intro?: string; id?: string }) {
  const t = THEME[v];
  if (!eyebrow && !heading && !intro) return null;
  return (
    <header>
      {eyebrow && <p className={t.eyebrow}>{eyebrow}</p>}
      {heading && <h2 id={id} className={t.h2}>{heading}</h2>}
      {intro && <p className={t.intro}>{intro}</p>}
    </header>
  );
}

/** Quiet typographic plate shown when a collection has no photograph yet. */
function Plate({ label, tall }: { label: string; tall?: boolean }) {
  const initial = label.replace(/[^A-Za-z0-9]/g, "").slice(0, 1).toUpperCase() || "·";
  return (
    <div className={`relative flex ${tall ? "aspect-[4/5]" : "aspect-[16/10]"} items-center justify-center overflow-hidden bg-gradient-to-br from-[#f1e8d8] via-[#e9dcc3] to-[#d8c7a3]`}>
      <div aria-hidden="true" className="absolute inset-4 rounded-[1.25rem] border border-[#b8922e]/30" />
      <span aria-hidden="true" className="font-serif text-8xl font-light text-[#b8922e]/55">{initial}</span>
    </div>
  );
}

// ---- lineup ---------------------------------------------------------------------

function Lineup({ b, ctx }: { b: B<"lineup">; ctx: Ctx }) {
  const { page, live, variant: v } = ctx; const t = THEME[v];
  const forced = live.forcedStoreHref;
  const lux = v === "luxury";
  return (
    <section className={t.section} aria-label={b.heading ?? "Lineup"}>
      <Head v={v} eyebrow={b.eyebrow} heading={b.heading} intro={b.intro} />
      <ul className={`mt-8 grid gap-5 ${lux ? "gap-y-10 sm:grid-cols-2 lg:grid-cols-3" : v === "guide" ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2"}`}>
        {b.items.map((it) => {
          const href = it.cta ? ctaHref(page, it.cta, forced, live.offers) : null;
          const body = (
            <>
              {lux ? (
                <div className="overflow-hidden rounded-[1.75rem]">
                  {it.image ? (
                    <div className="relative aspect-[4/5] bg-[#efe6d6]">
                      <Image src={it.image.src} alt={it.image.alt} fill sizes="(max-width:640px) 100vw, (max-width:1024px) 50vw, 33vw" className="object-cover transition duration-700 group-hover:scale-[1.04]" />
                    </div>
                  ) : <Plate label={it.title} tall />}
                </div>
              ) : it.image ? (
                <div className="relative aspect-[16/10] overflow-hidden rounded-t-2xl bg-paper-alt">
                  <Image src={it.image.src} alt={it.image.alt} fill sizes="(max-width:640px) 100vw, 33vw" className="object-cover" />
                </div>
              ) : null}
              <div className={lux ? "pt-5" : "p-5 sm:p-6"}>
                {it.badge && <p className={lux ? "font-serif text-[11px] uppercase tracking-[0.28em] text-[#9a7b2f]" : `inline-flex rounded-full bg-paper-alt px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-ink-soft`}>{it.badge}</p>}
                <h3 className={lux ? "mt-2 font-serif text-2xl font-medium leading-snug text-[#1c1917]" : "mt-2 text-lg font-bold leading-snug text-ink"}>{it.title}</h3>
                {it.copy && <p className={`mt-2 ${t.body} ${v === "showcase" ? "line-clamp-4" : ""}`}>{it.copy}</p>}
                {it.meta && (
                  <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
                    {Object.entries(it.meta).map(([k, val]) => <div key={k}><dt className="inline font-semibold capitalize">{k}: </dt><dd className="inline">{val}</dd></div>)}
                  </dl>
                )}
                {it.cta && (
                  <span className={`mt-4 inline-flex items-center gap-1.5 text-sm font-semibold ${lux ? "border-b border-[#b8922e] pb-0.5 text-[#1c1917]" : "text-ink group-hover:text-[var(--sp-accent)]"}`}>
                    {it.cta.label} <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                  </span>
                )}
              </div>
            </>
          );
          const cls = `group block ${lux ? "" : `${t.card} overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md`}`;
          return (
            <li key={it.title}>
              {href ? <Out href={href} className={cls}>{body}</Out> : <div className={cls}>{body}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---- deal cards -------------------------------------------------------------------

function DealCards({ b, ctx }: { b: B<"dealCards">; ctx: Ctx }) {
  const { page, live, variant: v } = ctx; const t = THEME[v];
  const state = windowState(b.window);
  const ended = state === "ended";
  return (
    <section id="deals" className={`${t.section} scroll-mt-24`} aria-labelledby="deals-h">
      <Head v={v} eyebrow={b.eyebrow} heading={b.heading} intro={b.intro} id="deals-h" />
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        {b.window?.label && (
          <span className={`rounded-full px-3 py-1 font-semibold ${ended ? "bg-red-50 text-red-700" : "bg-verified-soft text-verified-ink"}`}>
            {ended ? "Promo ended" : state === "upcoming" ? "Starts" : "Valid"} · {b.window.label}
          </span>
        )}
        {b.checkedLabel && <span className={t.chip}>{b.checkedLabel}</span>}
      </div>
      {b.note && <p className="mt-3 max-w-3xl text-sm text-ink-soft">{b.note}</p>}
      <ul className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {b.items.map((it) => {
          const href = it.cta ? ctaHref(page, it.cta, live.forcedStoreHref, live.offers) : undefined;
          const bar = (it.accent && ACCENTS[it.accent]) || "var(--sp-accent)";
          return (
            <li key={it.model ?? it.name} className={`${t.card} flex flex-col overflow-hidden ${ended ? "opacity-60" : ""}`}>
              <div className="h-1" style={{ background: bar }} />
              {it.image && (
                <div className="relative aspect-[4/3] bg-gradient-to-b from-paper-alt to-white">
                  <Image src={it.image.src} alt={it.image.alt} fill sizes="(max-width:768px) 100vw, 33vw" className="object-contain p-5" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                {it.bestFor && <p className="text-[11px] font-bold uppercase tracking-wider text-ink-soft">Best for · {it.bestFor}</p>}
                <h3 className="mt-1 text-lg font-bold leading-snug text-ink">{it.name}</h3>
                {it.model && <p className="mt-0.5 font-mono text-xs text-ink-soft">{it.model}</p>}
                {(it.price || it.offer) && (
                  <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    {it.price && <span className="text-3xl font-extrabold tracking-tight text-ink">{it.price}</span>}
                    {it.mrp && <span className="text-sm text-ink-soft line-through">{it.mrp}</span>}
                    {it.savings && <span className="rounded-full bg-verified-soft px-2.5 py-0.5 text-xs font-bold text-verified-ink">Save {it.savings}</span>}
                    {it.offer && <span className="text-sm font-bold text-verified-ink">{it.offer}</span>}
                  </div>
                )}
                {it.points && <ul className="mt-4 space-y-2">{it.points.map((p) => <li key={p} className="flex gap-2 text-sm leading-6 text-ink-soft"><Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-verified" />{p}</li>)}</ul>}
                {it.specs && (
                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-ledger-line pt-4 text-xs">
                    {it.specs.map((s) => <div key={s.label}><dt className="font-semibold uppercase tracking-wide text-ink-soft">{s.label}</dt><dd className="mt-0.5 text-ink">{s.value}</dd></div>)}
                  </dl>
                )}
                {it.verdict && <p className="mt-4 text-sm italic leading-6 text-ink-soft">{it.verdict}</p>}
                <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                  {it.code && <CodeButton code={it.code} href={ended ? undefined : href} />}
                  {href && !ended && <Out href={href} className={`${t.btn} ${it.code ? "" : "w-full"} flex-1`}>{it.cta?.label ?? "View on official store"} <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Out>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---- comparison -----------------------------------------------------------------

function Comparison({ b, ctx }: { b: B<"comparison">; ctx: Ctx }) {
  const t = THEME[ctx.variant];
  return (
    <section className={t.section}>
      <Head v={ctx.variant} eyebrow={b.eyebrow} heading={b.heading} intro={b.intro} />
      <div className={`${t.card} mt-6 overflow-x-auto`}>
        <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
          <thead><tr className="bg-paper-alt text-xs uppercase tracking-wider text-ink-soft">{b.columns.map((c) => <th key={c} scope="col" className="px-4 py-3 font-semibold capitalize">{c}</th>)}</tr></thead>
          <tbody>
            {b.rows.map((r, i) => (
              <tr key={i} className="border-t border-ledger-line align-top">
                {r.map((c, j) => j === 0 ? <th key={j} scope="row" className="px-4 py-3 font-bold text-ink">{c}</th> : <td key={j} className="px-4 py-3 leading-6 text-ink-soft">{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ---- tips / stack / prose / callout / cta / links --------------------------------

function Tips({ b, ctx }: { b: B<"tips">; ctx: Ctx }) {
  const t = THEME[ctx.variant]; const lux = ctx.variant === "luxury";
  return (
    <section className={t.section}>
      <Head v={ctx.variant} eyebrow={b.eyebrow} heading={b.heading} />
      <ul className={`${b.heading || b.eyebrow ? "mt-6" : ""} grid gap-3 ${b.items.length > 3 ? "sm:grid-cols-2" : ""}`}>
        {b.items.map((it, i) => (
          <li key={i} className={`${lux ? "border-b border-[#e7decf] pb-4" : `${t.card} p-4`} flex gap-3`}>
            <span aria-hidden="true" className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${lux ? "bg-[#f3ead6] text-[#9a7b2f]" : "bg-verified-soft text-verified-ink"}`}><Check className="h-3.5 w-3.5" strokeWidth={3} /></span>
            <span className={t.body}>{it}</span>
          </li>
        ))}
      </ul>
      {b.note && <p className="mt-3 text-xs text-ink-soft">{b.note}</p>}
    </section>
  );
}

function Stack({ b, ctx }: { b: B<"stack">; ctx: Ctx }) {
  const t = THEME[ctx.variant];
  return (
    <section className={t.section}>
      <div className={`${t.card} mx-auto max-w-2xl p-6 sm:p-8`}>
        <p className={t.eyebrow}>Worked example</p>
        <h2 className={`${t.h2} !text-2xl sm:!text-3xl`}>{b.title}</h2>
        {b.lead && <p className={`mt-2 ${t.body}`}>{b.lead}</p>}
        <dl className="mt-5 divide-y divide-dashed divide-ledger-line border-y border-dashed border-ledger-line font-mono text-sm">
          {b.lines.map((l, i) => <div key={i} className="flex items-baseline justify-between gap-4 py-2.5"><dt className="text-ink-soft">{l.label}</dt><dd className="shrink-0 font-bold text-ink">{l.value}</dd></div>)}
        </dl>
        {(b.total || b.saving) && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            {b.total && <p className="font-mono text-lg font-extrabold text-ink">{b.total}</p>}
            {b.saving && <span className="rounded-full bg-verified-soft px-3 py-1 text-sm font-bold text-verified-ink">{b.saving}</span>}
          </div>
        )}
        {b.note && <p className="mt-4 text-xs leading-5 text-ink-soft">{b.note}</p>}
      </div>
    </section>
  );
}

function Prose({ b, ctx }: { b: B<"prose">; ctx: Ctx }) {
  const t = THEME[ctx.variant];
  return (
    <section className={`${t.section} max-w-3xl`}>
      <Head v={ctx.variant} eyebrow={b.eyebrow} heading={b.heading} />
      <div className={`${b.heading ? "mt-5" : ""} space-y-4 ${t.body}`}>{b.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>
    </section>
  );
}

function Callout({ b }: { b: B<"callout"> }) {
  const tone = { info: ["bg-sky-50 border-sky-200 text-sky-900", Info], caution: ["bg-amber-50 border-amber-200 text-amber-900", TriangleAlert], verified: ["bg-verified-soft border-verified/30 text-verified-ink", ShieldCheck], disclosure: ["bg-paper-alt border-ledger-line text-ink-soft", Info] } as const;
  const [cls, Icon] = tone[b.tone];
  return <aside className={`mt-8 flex gap-3 rounded-2xl border p-4 text-sm leading-6 ${cls}`}><Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" /><p>{b.text}</p></aside>;
}

function CtaBand({ b, ctx }: { b: B<"cta">; ctx: Ctx }) {
  const { page, live, variant: v } = ctx; const t = THEME[v];
  const href = ctaHref(page, b.cta, live.forcedStoreHref, live.offers);
  if (!b.heading && !b.text && !b.eyebrow) return <div className="mt-8"><Out href={href} className={t.btn}>{b.cta.label} <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Out></div>;
  return (
    <section className={`${t.section}`}>
      <div className={`flex flex-col items-start justify-between gap-5 rounded-3xl p-7 sm:flex-row sm:items-center sm:p-10 ${v === "luxury" ? "bg-[#1c1917] text-[#faf7f2]" : "bg-ink text-white"}`}>
        <div className="max-w-xl">
          {b.eyebrow && <p className={`mb-2 text-[11px] font-semibold uppercase tracking-[0.28em] ${v === "luxury" ? "font-serif text-[#d9b45b]" : "font-mono text-white/60"}`}>{b.eyebrow}</p>}
          {b.heading && <h2 className={`font-serif text-2xl font-bold sm:text-3xl ${v === "luxury" ? "font-medium text-[#faf7f2]" : "text-white"}`}>{b.heading}</h2>}
          {b.text && <p className={`mt-2 text-sm leading-6 ${v === "luxury" ? "text-[#faf7f2]/80" : "text-white/80"}`}>{b.text}</p>}
        </div>
        <Out href={href} className={`${v === "luxury" ? "bg-[#faf7f2] text-[#1c1917] hover:bg-white" : "bg-white text-ink hover:bg-paper-alt"} inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full px-6 text-sm font-bold transition`}>{b.cta.label} <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Out>
      </div>
    </section>
  );
}

function LinkList({ b, ctx }: { b: B<"linkList">; ctx: Ctx }) {
  const t = THEME[ctx.variant];
  return (
    <section className={ctx.variant === "showcase" ? "mt-8" : t.section}>
      <Head v={ctx.variant} eyebrow={b.eyebrow} heading={b.heading} />
      <ul className="mt-4 flex flex-wrap gap-2">
        {b.items.map((l) => {
          const href = resolveAmazonHref(l.href);
          return (
            <li key={href + l.label}>
              {href.startsWith("/") ? <Link href={href} className={`${t.chip} inline-block transition hover:border-[var(--sp-accent)] hover:text-ink`}>{l.label}</Link> : <Out href={href} className={`${t.chip} inline-block`}>{l.label}</Out>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---- dispatcher -----------------------------------------------------------------

export function BlockList({ blocks, ctx }: { blocks: StoreBlock[]; ctx: Ctx }) {
  const { page, live } = ctx;
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "matcher":
            return (
              <MatcherBlock key={i} id={`${page.slug}-matcher-${i}`} eyebrow={b.eyebrow} heading={b.heading} intro={b.intro} chip={b.chip} variant={ctx.variant}
                glyph={page.design.iconShapes}
                options={b.options.map((o) => ({ id: o.id, label: o.label, headline: o.headline, name: o.name, detail: o.detail, bullets: o.bullets, note: o.note, ctaLabel: o.cta?.label, href: o.cta ? ctaHref(page, o.cta, live.forcedStoreHref, live.offers) : undefined }))} />
            );
          case "lineup": return <Lineup key={i} b={b} ctx={ctx} />;
          case "dealCards": return <DealCards key={i} b={b} ctx={ctx} />;
          case "comparison": return <Comparison key={i} b={b} ctx={ctx} />;
          case "tips": return <Tips key={i} b={b} ctx={ctx} />;
          case "stack": return <Stack key={i} b={b} ctx={ctx} />;
          case "prose": return <Prose key={i} b={b} ctx={ctx} />;
          case "callout": return <Callout key={i} b={b} />;
          case "cta": return <CtaBand key={i} b={b} ctx={ctx} />;
          case "linkList": return <LinkList key={i} b={b} ctx={ctx} />;
        }
      })}
    </>
  );
}

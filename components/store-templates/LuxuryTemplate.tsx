import Image from "next/image";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { BlockList } from "./Blocks";
import { Logo, RecordView, StickyCta, Tail, primaryHref, splitTitle, type TemplateProps } from "./shared";
import { THEME, monogram, outbound } from "./util";

/** Luxury: ivory editorial. Image-led, serif display type, gold hairlines. Degrades to typographic plates when a collection has no photo. */
export default function LuxuryTemplate({ page, live }: TemplateProps) {
  const t = THEME.luxury;
  const [main, sub] = splitTitle(page.hero.title);
  const href = primaryHref(page, live);
  const firstImg = page.blocks.flatMap((b) => (b.type === "lineup" ? b.items : [])).find((i) => i.image)?.image;
  const plate = page.hero.image ?? firstImg;
  const hasEdit = page.blocks.some((b) => b.type === "lineup");
  const ctx = { page, live, variant: "luxury" as const };

  return (
    <div style={{ ["--sp-accent" as string]: "#b8922e" }} className="mx-auto max-w-6xl px-4 pb-28 pt-4 sm:px-6 md:pb-16 lg:px-8">
      <RecordView storeSlug={page.brand.apiSlug} />

      <section className="relative overflow-hidden rounded-[2rem] border border-[#e7decf] bg-[#f7f1e6]">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col justify-center px-7 py-12 sm:px-12 sm:py-16 lg:py-24">
            <div className="flex items-center gap-3">
              {live.heroImageUrl
                ? <Logo page={page} live={live} size={40} className="!rounded-full border border-[#e1d6c2] !bg-white" />
                : <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full border border-[#d9c79b] bg-[#fffdf9] font-serif text-sm font-medium text-[#8a6d22]">{monogram(page.brand.name)}</span>}
              <p className={t.eyebrow}>{page.hero.eyebrow ?? "The edit"}</p>
            </div>
            <h1 className="mt-7 font-serif text-5xl font-light leading-[1.05] tracking-tight text-[#1c1917] sm:text-6xl">
              {main}
              {sub && <span className="mt-4 block font-serif text-xl font-normal italic leading-snug tracking-normal text-[#6b625a] sm:text-2xl">{sub}</span>}
            </h1>
            {page.hero.lead && <p className="mt-6 max-w-xl font-serif text-lg italic leading-relaxed text-[#57504a]">{page.hero.lead}</p>}
            {page.hero.context.map((c) => <p key={c} className="mt-3 max-w-xl text-sm leading-6 text-[#7a7168]">{c}</p>)}
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a href={href} {...outbound(href)} className={t.btn}>{page.hero.cta?.label ?? `Visit ${page.brand.name}`} <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></a>
              {hasEdit && <a href="#edit" className={t.btnGhost}>Browse the edit <ArrowDown aria-hidden="true" className="h-4 w-4" /></a>}
            </div>
            <p className="mt-5 text-xs text-[#8a8178]">We link you to the official store for live price, availability and terms.</p>
          </div>

          <div className="relative min-h-[20rem] lg:min-h-[34rem]">
            {plate ? (
              <Image src={plate.src} alt={plate.alt} fill priority sizes="(max-width:1024px) 100vw, 45vw" className="object-cover" />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#efe4cf] via-[#e6d7b9] to-[#cdb98c]">
                <div aria-hidden="true" className="absolute inset-6 rounded-[1.5rem] border border-[#b8922e]/35 sm:inset-10" />
                <div aria-hidden="true" className="absolute inset-12 rounded-[1.1rem] border border-[#b8922e]/20 sm:inset-16" />
                <div className="absolute inset-0 flex flex-col items-center justify-center text-[#8a6d22]">
                  <span className="font-serif text-[8rem] font-light leading-none sm:text-[10rem]">{monogram(page.brand.name)}</span>
                  <span className="mt-2 font-serif text-xs uppercase tracking-[0.4em]">{page.brand.domain ?? page.brand.name}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {page.highlights.length > 0 && (
        <ul className="mt-10 grid divide-y divide-[#e7decf] border-y border-[#e7decf] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {page.highlights.map((h, i) => (
            <li key={h.title} className="px-2 py-6 sm:px-8">
              <p className="font-serif text-xs tabular-nums text-[#b8922e]">{String(i + 1).padStart(2, "0")}</p>
              <h3 className="mt-2 font-serif text-xl font-medium text-[#1c1917]">{h.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-[#6b625a]">{h.body}</p>
            </li>
          ))}
        </ul>
      )}

      <div id="edit" className="scroll-mt-24">
        <BlockList blocks={page.blocks} ctx={ctx} />
      </div>
      <Tail page={page} live={live} variant="luxury" />
      <StickyCta page={page} live={live} tone="luxury" />
    </div>
  );
}

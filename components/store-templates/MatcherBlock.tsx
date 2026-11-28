"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { THEME, outbound, splitChips, type Variant } from "./util";

export interface MatcherOptionView {
  id: string;
  label: string;
  headline?: string;
  name?: string;
  detail?: string;
  bullets?: string[];
  note?: string;
  ctaLabel?: string;
  href?: string;
}
export interface IconShape { tag: "path" | "ellipse" | "circle" | "rect" | "line" | "polyline" | "polygon"; attrs: Record<string, string> }

const camel = (k: string) => k.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

function Glyph({ shapes, className }: { shapes: IconShape[]; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {shapes.map((s, i) => {
        const p: Record<string, string> = {};
        for (const [k, v] of Object.entries(s.attrs)) p[camel(k)] = v;
        const Tag = s.tag as "path";
        return <Tag key={i} {...p} />;
      })}
    </svg>
  );
}

export default function MatcherBlock({
  id, eyebrow, heading, intro, chip, options, variant, glyph,
}: {
  id: string; eyebrow?: string; heading: string; intro?: string; chip?: string;
  options: MatcherOptionView[]; variant: Variant; glyph?: IconShape[];
}) {
  const t = THEME[variant];
  const [active, setActive] = useState(options[0]?.id ?? "");
  const cur = options.find((o) => o.id === active) ?? options[0];
  if (!cur) return null;
  const lux = variant === "luxury";
  const chips = splitChips(chip);

  const cta = cur.href && cur.ctaLabel && (
    <a href={cur.href} {...outbound(cur.href)} className={`${t.btn} ${lux ? "" : "w-full sm:w-auto"}`}>
      {cur.ctaLabel} <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
    </a>
  );

  const detail = (
    <>
      {cur.headline && <p className={lux ? "font-serif text-sm italic text-[#8a7a58]" : "text-xs font-semibold uppercase tracking-wider text-ink-soft"}>{cur.headline}</p>}
      {cur.name && <h3 className={lux ? "mt-2 font-serif text-3xl font-medium leading-snug text-[#1c1917]" : "mt-1 text-xl font-bold leading-snug text-ink"}>{cur.name}</h3>}
      {cur.detail && <p className={`mt-3 ${t.body}`}>{cur.detail}</p>}
      {cur.bullets && (
        <ul className="mt-4 space-y-2.5">
          {cur.bullets.map((b) => (
            <li key={b} className={`flex gap-3 ${t.body}`}>
              <span aria-hidden="true" className={`mt-[0.6rem] h-1.5 ${lux ? "w-4" : "w-1.5 rounded-full"} shrink-0 ${t.mark}`} />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );

  return (
    <section id={id} className={`${t.section} scroll-mt-24`} aria-labelledby={`${id}-h`}>
      {eyebrow && <p className={t.eyebrow}>{eyebrow}</p>}
      <h2 id={`${id}-h`} className={t.h2}>{heading}</h2>
      {intro && <p className={t.intro}>{intro}</p>}
      {chips.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">{chips.map((c) => <li key={c} className={t.chip}>{c}</li>)}</ul>
      )}

      {lux ? (
        <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)]">
          <div role="tablist" aria-label={heading} className="flex flex-col divide-y divide-[#e7decf] border-y border-[#e7decf]">
            {options.map((o, i) => (
              <button key={o.id} type="button" role="tab" aria-selected={active === o.id} onClick={() => setActive(o.id)}
                className={`group flex items-baseline gap-4 py-4 text-left transition ${active === o.id ? "text-[#1c1917]" : "text-[#8a8178] hover:text-[#1c1917]"}`}>
                <span className="font-serif text-xs tabular-nums text-[#b8922e]">{String(i + 1).padStart(2, "0")}</span>
                <span className={`font-serif text-xl ${active === o.id ? "font-medium" : ""}`}>{o.label}</span>
                <span aria-hidden="true" className={`ml-auto h-px w-8 transition-all ${active === o.id ? "w-12 bg-[#b8922e]" : "bg-transparent"}`} />
              </button>
            ))}
          </div>
          <div role="tabpanel" className="relative overflow-hidden rounded-[1.75rem] border border-[#e7decf] bg-[#f7f1e6] p-8 sm:p-10">
            {glyph && <Glyph shapes={glyph} className="pointer-events-none absolute -right-4 -top-4 h-40 w-40 text-[#b8922e]/15" />}
            <div className="relative">{detail}{cur.note && <p className="mt-4 text-xs text-[#8a8178]">{cur.note}</p>}<div className="mt-7">{cta}</div></div>
          </div>
        </div>
      ) : (
        <>
          <div role="tablist" aria-label={heading} className="mt-6 flex flex-wrap gap-2">
            {options.map((o) => (
              <button key={o.id} type="button" role="tab" aria-selected={active === o.id} onClick={() => setActive(o.id)}
                className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition ${active === o.id ? t.tabOn : t.tabOff}`}>
                {o.label}
              </button>
            ))}
          </div>
          <div role="tabpanel" className={`${t.card} mt-4 grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.25fr_1fr]`}>
            <div>{detail}</div>
            <div className="relative flex flex-col justify-between gap-5 overflow-hidden rounded-xl bg-paper-alt p-5">
              {glyph && <Glyph shapes={glyph} className="h-14 w-14 text-[var(--sp-accent)]" />}
              {cur.note && <p className="text-sm font-medium text-ink">{cur.note}</p>}
              {cta}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

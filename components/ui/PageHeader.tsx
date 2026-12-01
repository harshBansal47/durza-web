import type { ReactNode } from "react";

/**
 * The shared header for every route that is not a listing hub: eyebrow pill, display title with a
 * tinted last word, lede, optional actions and meta. Hubs use `ListingHero`; this is its calmer
 * sibling, so the two always read as one family. The title keeps its exact wording for SEO.
 */
export default function PageHeader({
  eyebrow,
  title,
  lede,
  actions,
  meta,
  children,
  className = "",
}: {
  eyebrow?: ReactNode;
  title: string;
  lede?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const words = title.trim().split(/\s+/);
  const last = words.pop() ?? "";
  return (
    <header className={`page-header ${className}`}>
      {eyebrow && <p className="eyebrow-pill">{eyebrow}</p>}
      <h1 className="mt-4 max-w-3xl text-4xl leading-[1.05] text-ink sm:text-5xl">
        {words.length > 0 ? `${words.join(" ")} ` : ""}
        <span className="grad-word">{last}</span>
      </h1>
      {lede && <div className="lede mt-4">{lede}</div>}
      {actions && <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div>}
      {meta && <div className="mt-5">{meta}</div>}
      {children}
    </header>
  );
}

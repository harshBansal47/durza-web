import Link from "next/link";
import type { ReactNode } from "react";
import { Check } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";

export type LegalTocItem = { id: string; label: string };
export type LegalRelatedLink = { href: string; label: string };

/**
 * The shared shell for Durza's long-form informational pages (About, Contact, Privacy, Terms,
 * Affiliate Disclosure). Legal copy stays exactly as authored in the page component; this shell only
 * supplies layout: the shared `PageHeader`, a sticky table of contents aligned to the same
 * container as the content, a calm highlights panel and a consistent reading measure.
 */
export default function LegalPage({
  eyebrow,
  title,
  lede,
  updated,
  highlights,
  toc,
  related,
  children,
}: {
  eyebrow: string;
  title: string;
  lede?: ReactNode;
  updated?: string;
  highlights?: string[];
  toc?: LegalTocItem[];
  related?: LegalRelatedLink[];
  children: ReactNode;
}) {
  const showToc = !!toc && toc.length > 0;
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-ink-soft">
        <Link href="/" className="hover:text-accent">
          Home
        </Link>
        <span className="px-2" aria-hidden="true">
          /
        </span>
        <span className="text-ink">{title}</span>
      </nav>

      <PageHeader
        eyebrow={eyebrow}
        title={title}
        lede={lede}
        meta={
          updated ? (
            <p className="inline-flex items-center gap-2 rounded-full border border-ledger-line bg-white/80 px-3 py-1 text-xs text-ink-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-verified" aria-hidden="true" />
              Last updated {updated}
            </p>
          ) : undefined
        }
      />

      <div className={`mt-10 grid gap-10 ${showToc ? "lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-14" : ""}`}>
        {showToc && (
          <aside className="hidden lg:block">
            <nav className="sticky top-24" aria-label="On this page">
              <p className="eyebrow mb-3">On this page</p>
              <ul className="space-y-0.5 border-l border-ledger-line">
                {toc.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-sm text-ink-soft transition-colors hover:border-accent hover:text-ink"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        )}

        <div className="min-w-0 max-w-3xl">
          <article className="space-y-4 text-ink-soft">
            {highlights && highlights.length > 0 && (
              <div className="surface-tint mb-8 p-6">
                <p className="eyebrow mb-3">Key highlights</p>
                <ul className="space-y-2.5">
                  {highlights.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-6 text-ink">
                      <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-verified-ink" strokeWidth={3} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {children}
          </article>

          {related && related.length > 0 && (
            <nav className="mt-14 border-t border-ledger-line pt-8" aria-label="Related pages">
              <h2 className="text-xl text-ink">Keep reading</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {related.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="chip">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";

export interface CollectionHubItem {
  slug: string;
  category: string;
  title: string;
  heroImage: string;
  summary: string;
  products: { id: string; name: string; image: string; priceLabel: string }[];
  productCount: number;
}

type Filter = string;

export default function CollectionsHub({ items }: { items: CollectionHubItem[] }) {
  const [active, setActive] = useState<Filter>("All");
  const [query, setQuery] = useState("");

  const filters = useMemo(() => {
    const all: { label: string; value: Filter }[] = [{ label: `All (${items.length})`, value: "All" }];
    const categories = Array.from(new Set(items.map((item) => item.category))).sort((a, b) =>
      a.localeCompare(b),
    );
    for (const category of categories) {
      const count = items.filter((item) => item.category === category).length;
      all.push({ label: `${category} (${count})`, value: category });
    }
    return all;
  }, [items]);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return items.filter((item) =>
      (active === "All" || item.category === active)
      && (!normalizedQuery || `${item.title} ${item.category} ${item.products.map((product) => product.name).join(" ")}`.toLocaleLowerCase().includes(normalizedQuery)),
    );
  }, [active, items, query]);

  return (
    <div>
      <div className="flex flex-col gap-4 border-y border-ledger-line py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Filter storefront categories">
          {filters.map((filter) => {
            const selected = active === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setActive(filter.value)}
                className={`inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition ${
                  selected ? "border-ink bg-ink text-white" : "border-ledger-line bg-white text-ink-soft hover:border-ink/30 hover:text-ink"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
        <label className="relative block sm:w-64">
          <span className="sr-only">Search storefronts and products</span>
          <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search storefronts"
            className="h-10 w-full rounded-lg border border-ledger-line bg-white pl-9 pr-3 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
          />
        </label>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
        {filtered.map((item) => (
          <Link
            key={item.slug}
            href={`/collections/${item.slug}`}
            aria-label={`Shop ${item.title}, ${item.productCount} products`}
            className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-ledger-line bg-white transition-colors hover:border-ink/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <div className="grid aspect-[1.7/1] grid-cols-3 gap-px bg-paper-alt">
              {item.products.length > 0 ? item.products.map((product) => (
                <div key={product.id} className="relative overflow-hidden bg-paper-alt">
                  <Image
                    src={product.image || item.heroImage || "/collections/amazon-beauty-toolkit/product-placeholder.svg"}
                    alt={`${product.name} in ${item.title}`}
                    fill
                    sizes="(max-width: 640px) 33vw, (max-width: 1280px) 25vw, 20vw"
                    loading="lazy"
                    unoptimized
                    className="object-contain p-2 transition-transform duration-300 group-hover:scale-[1.03] sm:p-3"
                  />
                </div>
              )) : item.heroImage ? (
                <div className="relative col-span-3 overflow-hidden bg-paper-alt">
                  <Image src={item.heroImage} alt="" fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" />
                </div>
              ) : (
                <div className="col-span-3 flex items-center justify-center bg-paper-alt text-sm text-ink-soft">Product picks coming soon</div>
              )}
            </div>
            <div className="flex flex-1 flex-col p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-xs font-medium text-ink-soft">{item.category}</span>
                <span className="shrink-0 text-xs text-ink-soft">
                  {item.productCount} {item.productCount === 1 ? "product" : "products"}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-semibold leading-snug text-ink sm:text-xl">{item.title}</h2>
              {item.summary ? <p className="mt-1 line-clamp-1 text-sm text-ink-soft">{item.summary}</p> : null}
              <span className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-ink px-4 text-sm font-semibold text-white transition-colors group-hover:bg-accent">
                Shop this storefront <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </span>
            </div>
          </Link>
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="mt-8 rounded-xl border border-dashed border-ledger-line bg-white p-8 text-center text-ink-soft">
          No storefronts match this search.
        </p>
      )}
    </div>
  );
}

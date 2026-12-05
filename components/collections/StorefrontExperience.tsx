"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import { GO_REL } from "@/lib/go";
import {
  COLLECTION_PLACEHOLDER_IMAGE,
  type CollectionExperienceData,
  type CollectionExperienceProduct,
} from "@/lib/collection-experience";

function numericPrice(label?: string): number | null {
  const match = label?.match(/₹\s*([\d,]+(?:\.\d+)?)/);
  if (!match) return null;
  const value = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(value) ? value : null;
}

function merchantName(product: CollectionExperienceProduct): string {
  if (product.merchant) return product.merchant;
  try {
    const url = new URL(product.amazonUrl, "https://durza.in");
    const storePath = url.pathname.match(/^\/(?:go|stores)\/([^/]+)/i)?.[1];
    if (storePath) return decodeURIComponent(storePath).replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
    const trackedDestination = url.searchParams.get("url") || url.searchParams.get("ulp");
    const hostname = trackedDestination
      ? new URL(trackedDestination).hostname.replace(/^www\./i, "")
      : url.hostname.replace(/^www\./i, "");
    if (hostname.includes("amazon.")) return "Amazon";
    if (/vcommission|admitad|impact|awin|cuelinks/i.test(hostname)) return product.brand;
    return hostname.split(".")[0].replace(/[-_]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
  } catch {
    return product.brand;
  }
}

function discountLabel(product: CollectionExperienceProduct): string | null {
  const price = numericPrice(product.priceLabel);
  const mrp = numericPrice(product.mrpLabel);
  if (price === null || mrp === null || mrp <= price) return null;
  return `${Math.round(((mrp - price) / mrp) * 100)}% off`;
}

function StorefrontImage({ product, priority = false }: { product: CollectionExperienceProduct; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  const source = failed ? COLLECTION_PLACEHOLDER_IMAGE : product.image || COLLECTION_PLACEHOLDER_IMAGE;

  return (
    <Image
      src={source}
      alt={`${product.brand} ${product.name}`}
      fill
      sizes="(max-width: 640px) 44vw, (max-width: 1024px) 30vw, 22vw"
      priority={priority}
      loading={priority ? undefined : "lazy"}
      unoptimized={/^https?:\/\//i.test(source)}
      onError={() => setFailed(true)}
      className="object-contain p-3 transition-transform duration-300 group-hover:scale-[1.035] sm:p-5"
    />
  );
}

function ProductCard({ product, priority }: { product: CollectionExperienceProduct; priority: boolean }) {
  const currentPrice = numericPrice(product.priceLabel);
  const originalPrice = numericPrice(product.mrpLabel);
  const discount = discountLabel(product);
  const merchant = merchantName(product);

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-ledger-line bg-white transition-colors hover:border-ink/20">
      <div className="relative aspect-square overflow-hidden bg-paper-alt">
        <StorefrontImage product={product} priority={priority} />
      </div>
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="truncate text-xs font-medium text-ink-soft" title={merchant}>{merchant}</p>
        <h3 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-ink sm:text-[15px]">
          {product.name}
        </h3>
        <div className="mt-3 flex min-h-6 flex-wrap items-baseline gap-x-2 gap-y-1">
          {currentPrice !== null && product.priceLabel !== "Check price" ? (
            <span className="text-base font-bold text-ink">{product.priceLabel}</span>
          ) : (
            <span className="text-sm font-medium text-ink-soft">Check latest price</span>
          )}
          {currentPrice !== null && originalPrice !== null && originalPrice > currentPrice ? (
            <span className="text-xs text-ink-soft line-through">{product.mrpLabel}</span>
          ) : null}
          {discount ?           <span className="text-xs font-semibold text-verified-ink">{discount}</span> : null}
        </div>
        <a
          href={product.amazonUrl}
          target="_blank"
          rel={GO_REL}
          aria-label={`Shop ${product.name} at ${merchant}`}
          className="btn btn-primary btn-sm mt-4 w-full justify-center"
        >
          Shop at {merchant}
          <ArrowUpRight aria-hidden="true" className="ml-1 h-4 w-4" />
        </a>
      </div>
    </article>
  );
}

export default function StorefrontExperience({ data }: { data: CollectionExperienceData }) {
  const [query, setQuery] = useState("");
  const [brand, setBrand] = useState("all");
  const [subcategory, setSubcategory] = useState("all");
  const [sort, setSort] = useState("curated");
  const brands = useMemo(
    () => [...new Set(data.allProducts.map((product) => product.brand).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b)),
    [data.allProducts],
  );
  const subcategories = useMemo(
    () => [...new Set(data.allProducts.map((product) => product.subcategory).filter((value): value is string => Boolean(value)))]
      .sort((a, b) => a.localeCompare(b)),
    [data.allProducts],
  );

  const categories = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return data.categories.map((category) => {
      let products = category.products.filter((product) => {
        const matchesBrand = brand === "all" || product.brand === brand;
        const matchesSubcategory = subcategory === "all" || product.subcategory === subcategory;
        const matchesQuery = !normalizedQuery
          || `${product.name} ${product.brand} ${merchantName(product)}`.toLocaleLowerCase().includes(normalizedQuery);
        return matchesBrand && matchesSubcategory && matchesQuery;
      });
      if (sort === "price-low") {
        products = [...products].sort((a, b) => (numericPrice(a.priceLabel) ?? Number.MAX_SAFE_INTEGER) - (numericPrice(b.priceLabel) ?? Number.MAX_SAFE_INTEGER));
      } else if (sort === "price-high") {
        products = [...products].sort((a, b) => (numericPrice(b.priceLabel) ?? -1) - (numericPrice(a.priceLabel) ?? -1));
      }
      return { ...category, products };
    }).filter((category) => category.products.length > 0);
  }, [brand, data.categories, query, sort, subcategory]);
  const visibleCount = categories.reduce((count, category) => count + category.products.length, 0);
  const heroProducts = data.allProducts.slice(0, 3);

  return (
    <main className="min-h-screen bg-paper text-ink">
      <div className="mx-auto max-w-7xl px-4 pb-14 pt-5 sm:px-6 sm:pt-8 lg:px-8">
        <Link href="/collections" className="inline-flex min-h-10 items-center text-sm font-medium text-ink-soft hover:text-accent">
          Storefronts <span className="mx-2 text-ledger-line">/</span> {data.eyebrow}
        </Link>

        <section className="mt-3 grid overflow-hidden rounded-2xl border border-ledger-line bg-white md:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col justify-center p-5 sm:p-8 lg:p-10">
            <p className="eyebrow text-accent">{data.eyebrow}</p>
            <h1 className="mt-3 max-w-2xl text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl lg:text-5xl">
              {data.title}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-ink-soft sm:text-base">
              {data.description}
            </p>
            <p className="mt-5 text-sm font-medium text-ink">
              {data.allProducts.length.toLocaleString("en-IN")} {data.allProducts.length === 1 ? "product" : "products"}
              {data.categories.length > 1 ? ` · ${data.categories.length} categories` : ""}
            </p>
          </div>
          <div className="grid min-h-48 grid-cols-3 gap-px bg-paper-alt md:min-h-72">
            {heroProducts.length > 0 ? heroProducts.map((product, index) => (
              <div key={product.id} className="relative overflow-hidden bg-paper-alt">
                <StorefrontImage product={product} priority={index === 0} />
              </div>
            )) : data.heroImage ? (
              <div className="relative col-span-3 min-h-48 md:min-h-72">
                <Image src={data.heroImage} alt="" fill priority sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
              </div>
            ) : null}
          </div>
        </section>

        {data.categories.length > 1 ? (
          <nav aria-label="Shop product categories" className="mt-6 overflow-x-auto">
            <ul className="flex min-w-max gap-2 pb-1">
              {data.categories.map((category) => (
                <li key={category.slug}>
                  <a
                    href={`#${encodeURIComponent(category.slug)}`}
                    className="inline-flex min-h-10 items-center rounded-full border border-ledger-line bg-white px-4 text-sm font-medium text-ink-soft transition hover:border-accent hover:text-accent"
                  >
                    {category.title}{" "}
                    <span className="ml-2 text-xs text-ink-soft/70">{category.products.length}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}

        <section className="mt-7" aria-label="Browse products">
          <div className="flex flex-col gap-4 border-b border-ledger-line pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-ink sm:text-2xl">Shop the edit</h2>
              <p className="mt-1 text-sm text-ink-soft">
                {visibleCount} {visibleCount === 1 ? "product" : "products"} to explore
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <label className="relative col-span-2 sm:col-span-1">
                <span className="sr-only">Search products</span>
                <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search products"
                  className="h-10 w-full rounded-lg border border-ledger-line bg-white pl-9 pr-3 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/15 sm:w-48"
                />
              </label>
              {brands.length > 1 ? (
                <label>
                  <span className="sr-only">Filter by brand</span>
                  <select
                    value={brand}
                    onChange={(event) => setBrand(event.target.value)}
                    className="h-10 w-full rounded-lg border border-ledger-line bg-white px-3 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
                  >
                    <option value="all">All brands</option>
                    {brands.map((name) => <option key={name} value={name}>{name}</option>)}
                  </select>
                </label>
              ) : null}
              {subcategories.length > 1 ? (
                <label>
                  <span className="sr-only">Filter by product subcategory</span>
                  <select
                    value={subcategory}
                    onChange={(event) => setSubcategory(event.target.value)}
                    className="h-10 w-full rounded-lg border border-ledger-line bg-white px-3 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
                  >
                    <option value="all">All subcategories</option>
                    {subcategories.map((name) => <option key={name} value={name}>{name}</option>)}
                  </select>
                </label>
              ) : null}
              <label>
                <span className="sr-only">Sort products</span>
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  className="h-10 w-full rounded-lg border border-ledger-line bg-white px-3 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/15"
                >
                  <option value="curated">Featured</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
              </label>
            </div>
          </div>

          {categories.length > 0 ? (
            <div className="space-y-10 pt-6 sm:space-y-12 sm:pt-8">
              {categories.map((category) => (
                <section key={category.slug} id={category.slug} className="scroll-mt-6">
                  {data.categories.length > 1 ? (
                    <div className="mb-4 flex items-baseline justify-between gap-3">
                      <h3 className="text-lg font-semibold text-ink sm:text-xl">{category.title}</h3>
                      <span className="shrink-0 text-xs text-ink-soft">{category.products.length} items</span>
                    </div>
                  ) : null}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                    {category.products.map((product, index) => (
                      <ProductCard key={product.id} product={product} priority={index === 0} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="py-16 text-center">
              <p className="font-semibold text-ink">No products match this search.</p>
              <button type="button" onClick={() => { setQuery(""); setBrand("all"); setSubcategory("all"); }} className="mt-2 text-sm font-semibold text-accent underline underline-offset-4">
                Clear filters
              </button>
            </div>
          )}
        </section>

        <p className="mt-10 border-t border-ledger-line pt-4 text-xs leading-5 text-ink-soft">
          Durza may earn a commission on qualifying purchases; your price stays the same. Prices are shown only when supplied with this selection and may change at the merchant.
        </p>
      </div>
    </main>
  );
}

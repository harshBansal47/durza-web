import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import CollectionExperience from "@/components/collections/CollectionExperience";
import { getPage, listPages } from "@/lib/content";
import { toCollectionExperience } from "@/lib/collection-experience";
import { absoluteUrl, breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const pages = await listPages("collection").catch(() => []);
  return pages.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage("collection", slug);
  if (!page) {
    return { title: "Collection not found", robots: { index: false, follow: false } };
  }

  const title = page.seo_title || page.title;
  const description = page.meta_description || page.description;
  const canonical = page.canonical_url || `/collections/${page.slug}`;
  const image = page.hero_image_url || undefined;
  const noindex = page.is_indexable === false || page.needs_review === true;

  return {
    title,
    description,
    alternates: { canonical },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
    openGraph: {
      title,
      description,
      url: absoluteUrl(canonical),
      type: "website",
      ...(image ? { images: [{ url: image }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  // PostgreSQL is the only content source. No static collection fallback.
  const page = await getPage("collection", slug);
  if (!page) notFound();
  const data = toCollectionExperience(page);

  const categoryList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${data.title} routine steps`,
    description: data.description,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    numberOfItems: data.categories.length,
    itemListElement: data.categories.map((category, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: `${category.stepLabel}: ${category.title}`,
      description: category.shortIntro,
      url: absoluteUrl(`${data.canonical}#${category.slug}`),
    })),
  };

  const productList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${data.title} products`,
    numberOfItems: data.allProducts.length,
    itemListElement: data.allProducts.slice(0, 24).map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: `${product.brand} ${product.name}`,
      url: product.amazonUrl,
    })),
  };

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: data.title,
    description: data.description,
    author: {
      "@type": "Person",
      name: data.authorName || "Durza Editorial",
      url: absoluteUrl("/about"),
    },
    datePublished: page.published_at || undefined,
    dateModified: page.updated_at || undefined,
    mainEntityOfPage: { "@type": "WebPage", "@id": absoluteUrl(data.canonical) },
  };

  return (
    <>
      <JsonLd data={collectionJsonLd} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Collections", path: "/collections" },
          { name: data.heroLead || data.title, path: data.canonical },
        ])}
      />
      <JsonLd data={categoryList} />
      <JsonLd data={productList} />
      {data.faqs.length > 0 ? <JsonLd data={faqPageJsonLd(data.faqs)} /> : null}

      <CollectionExperience data={data} />

      {data.faqs.length > 0 ? (
        <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6" aria-labelledby="collection-faq">
          <h2 id="collection-faq" className="font-serif text-2xl font-extrabold text-[#2C2420]">
            Frequently asked questions
          </h2>
          <div className="mt-4 space-y-3">
            {data.faqs.map((faq) => (
              <details key={faq.question} className="group rounded-2xl border border-[#E8DDD2] bg-white p-4">
                <summary className="cursor-pointer list-none font-semibold text-[#2C2420] marker:content-none">
                  {faq.question}
                </summary>
                <p className="mt-3 text-sm leading-7 text-[#7A6A5F]">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
      ) : null}

      {data.relatedLinks.length > 0 ? (
        <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6" aria-labelledby="collection-related">
          <div className="border-t border-[#E8DDD2] pt-6">
            <h2 id="collection-related" className="font-serif text-xl font-bold text-[#2C2420]">
              Keep exploring
            </h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {data.relatedLinks.map((link) => (
                <li key={link.href}>
                  {link.external || /^https?:/.test(link.href) ? (
                    <a
                      href={link.href}
                      rel="noopener noreferrer nofollow"
                      target="_blank"
                      className="inline-flex min-h-11 items-start gap-1.5 text-sm text-[#8F4E38] hover:underline"
                    >
                      <span aria-hidden="true">→</span>
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      href={link.href}
                      className="inline-flex min-h-11 items-start gap-1.5 text-sm text-[#8F4E38] hover:underline"
                    >
                      <span aria-hidden="true">→</span>
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  );
}

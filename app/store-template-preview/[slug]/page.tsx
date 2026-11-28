import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoreTemplatePage from "@/components/store-templates/StoreTemplatePage";
import { loadEditorialStorePage } from "@/lib/store-pages/editorial";

/**
 * Side-by-side migration aid: renders a store's editorial page through its
 * template at /store-template-preview/{slug}, including unpublished drafts.
 * Never indexed. Disabled in production unless STORE_TEMPLATE_PREVIEW=1.
 *
 * The editorial row is the only source here — JSON files are import/export
 * data and are never read at runtime, even as a fallback.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Preview({ params }: { params: Promise<{ slug: string }> }) {
  if (process.env.NODE_ENV === "production" && process.env.STORE_TEMPLATE_PREVIEW !== "1") notFound();
  const { slug } = await params;
  const editorialPage = await loadEditorialStorePage(slug, {
    fresh: true,
    includeUnpublished: true,
  });
  if (!editorialPage) notFound();
  return <StoreTemplatePage page={editorialPage} />;
}

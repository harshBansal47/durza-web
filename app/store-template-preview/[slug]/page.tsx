import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StoreTemplatePage from "@/components/store-templates/StoreTemplatePage";
import { loadStorePage } from "@/lib/store-pages/load";

/**
 * Side-by-side migration aid: renders a store's JSON document through its template at
 * /store-template-preview/{slug}, even while the hand-built page still owns /stores/{slug}.
 * Never indexed. Disabled in production unless STORE_TEMPLATE_PREVIEW=1.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function Preview({ params }: { params: Promise<{ slug: string }> }) {
  if (process.env.NODE_ENV === "production" && process.env.STORE_TEMPLATE_PREVIEW !== "1") notFound();
  const { slug } = await params;
  const doc = loadStorePage(slug);
  if (!doc) notFound();
  return <StoreTemplatePage page={doc} />;
}

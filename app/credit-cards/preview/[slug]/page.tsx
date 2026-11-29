import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import CreditCardDetail from "@/components/credit-cards/CreditCardDetail";
import { api } from "@/lib/api";
import { CREDIT_CARDS_PREVIEW, CREDIT_CARDS_ENABLED, CREDIT_CARDS_PREVIEW_TOKEN } from "@/lib/credit-card-flags";
import { creditCardOrNotFound } from "@/lib/credit-card-pages";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

async function requirePreview(): Promise<void> {
  if (!CREDIT_CARDS_ENABLED || !CREDIT_CARDS_PREVIEW || !CREDIT_CARDS_PREVIEW_TOKEN) notFound();
  const presented = (await headers()).get("x-preview-token");
  if (!presented) notFound();
  const expected = Buffer.from(CREDIT_CARDS_PREVIEW_TOKEN);
  const actual = Buffer.from(presented);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) notFound();
}

function loadPreview(slug: string, token: string) {
  return creditCardOrNotFound(() => api.getCreditCardPreview(slug, token));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requirePreview();
  const { slug } = await params;
  const token = (await headers()).get("x-preview-token") as string;
  const card = await loadPreview(slug, token);
  return {
    title: `Preview: ${card.name} | Durza`,
    robots: { index: false, follow: false },
    alternates: { canonical: `/credit-cards/preview/${card.slug}` },
  };
}

export default async function CreditCardPreviewPage({ params }: Props) {
  await requirePreview();
  const { slug } = await params;
  const token = (await headers()).get("x-preview-token") as string;
  const card = await loadPreview(slug, token);
  return <CreditCardDetail card={card} preview />;
}

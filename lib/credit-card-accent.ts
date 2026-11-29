/**
 * Static tints derived from committed artwork by `npm run cards:accents`.
 * The map is presentation-only: it never changes facts, ordering or links.
 */

import accents from "@/lib/credit-card-accents.json";

export type CardAccentTone = "light" | "dark";
export type CardArtOrientation = "landscape" | "portrait";

export interface CardAccent {
  hex: string;
  tone: CardAccentTone;
  orientation: CardArtOrientation;
}

export const DEFAULT_CARD_ACCENT: CardAccent = {
  hex: "#6b7280",
  tone: "dark",
  orientation: "landscape",
};

const ACCENTS = accents as Record<string, Partial<CardAccent>>;

/** Unknown slugs, malformed generated values and future API shapes all fall back safely. */
export function accentFor(slug: string | null | undefined): CardAccent {
  if (!slug) return DEFAULT_CARD_ACCENT;
  const value = ACCENTS[slug];
  if (!value) return DEFAULT_CARD_ACCENT;
  return {
    hex: /^#[0-9a-f]{6}$/i.test(value.hex ?? "") ? value.hex as string : DEFAULT_CARD_ACCENT.hex,
    tone: value.tone === "light" || value.tone === "dark" ? value.tone : DEFAULT_CARD_ACCENT.tone,
    orientation:
      value.orientation === "portrait" || value.orientation === "landscape"
        ? value.orientation
        : DEFAULT_CARD_ACCENT.orientation,
  };
}

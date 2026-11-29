import Image from "next/image";
import { accentFor } from "@/lib/credit-card-accent";
import type { CreditCard } from "@/lib/credit-cards";

type ArtVariant = "tile" | "compact" | "hero" | "fan" | "sticky";

const SIZES: Record<ArtVariant, string> = {
  tile: "(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 320px",
  compact: "(max-width: 640px) 92vw, (max-width: 1024px) 30vw, 260px",
  hero: "(max-width: 1024px) 92vw, 480px",
  fan: "220px",
  sticky: "64px",
};

/**
 * Quiet, orientation-aware art panel. The accent tints the surround; the card
 * artwork supplies the colour. No remote request is made by this component.
 */
export default function CardArt({
  card,
  variant = "tile",
  priority = false,
  className = "",
}: {
  card: CreditCard;
  variant?: ArtVariant;
  priority?: boolean;
  className?: string;
}) {
  const accent = accentFor(card.slug);
  const portrait = accent.orientation === "portrait";
  const src =
    variant === "hero" || variant === "fan"
      ? card.image?.asset_640_path
      : card.image?.asset_320_path ?? card.image?.asset_640_path;
  const ready = card.image?.status === "ready" && Boolean(src);
  const decorative = variant === "fan";

  const panelStyle = {
    background: `radial-gradient(circle at 28% 20%, color-mix(in srgb, ${accent.hex} 16%, white), color-mix(in srgb, ${accent.hex} 8%, white) 58%, color-mix(in srgb, ${accent.hex} 5%, white))`,
  };

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-[1.25rem] border border-ledger-line shadow-[var(--shadow-hairline)] ${
        variant === "sticky"
          ? "h-12 w-16 shrink-0"
          : `w-full ${portrait ? "aspect-[640/1015] py-[9%]" : "aspect-[499/316] px-[9%]"}`
      } ${className}`}
      style={panelStyle}
      aria-hidden={decorative || undefined}
    >
      {ready ? (
        <div
          className={`relative ${
            variant === "sticky"
              ? "h-10 w-full"
              : variant === "hero"
                ? portrait
                  ? "h-[92%] aspect-[640/1015]"
                  : "w-[92%] aspect-[499/316]"
                : portrait
                  ? "h-[82%] aspect-[640/1015]"
                  : "w-[82%] aspect-[499/316]"
          }`}
        >
          <Image
            src={src as string}
            alt={decorative ? "" : `${card.name} artwork`}
            fill
            sizes={SIZES[variant]}
            className="object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.16)]"
            loading={priority ? "eager" : "lazy"}
            {...(priority ? { fetchPriority: "high" as const } : {})}
          />
        </div>
      ) : (
        <div
          role={decorative ? undefined : "img"}
          aria-label={decorative ? undefined : `${card.name} artwork is not available yet`}
          className={`flex h-full w-full items-center justify-center px-2 text-center font-serif leading-tight text-ink-soft ${
            variant === "sticky" ? "text-[10px]" : "text-lg"
          }`}
        >
          <span className="line-clamp-3">{card.issuer.name}</span>
        </div>
      )}
    </div>
  );
}

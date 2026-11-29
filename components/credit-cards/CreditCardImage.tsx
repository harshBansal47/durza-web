import Image from "next/image";
import type { CreditCard } from "@/lib/credit-cards";

/**
 * Local WebP artwork when the controlled fetch produced an asset; otherwise a
 * CSS-only placeholder. No client-side request is ever made to the image host.
 */
export default function CreditCardImage({
  card,
  variant = "640",
  priority = false,
  className = "",
}: {
  card: CreditCard;
  variant?: "320" | "640";
  priority?: boolean;
  className?: string;
}) {
  const src =
    variant === "320" ? card.image?.asset_320_path : card.image?.asset_640_path;
  if (!src || card.image?.status !== "ready") {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-paper-alt to-durza-soft font-serif text-2xl text-ink-soft ${className}`}
        role="img"
        aria-label={`${card.name} artwork is not available yet`}
      >
        <span className="px-4 text-center">{card.issuer.name}</span>
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden bg-paper-raised ${className}`}>
      <Image
        src={src}
        alt={`${card.name} card artwork`}
        fill
        sizes={variant === "320" ? "120px" : "(max-width: 768px) 100vw, 420px"}
        priority={priority}
        className="object-contain"
      />
    </div>
  );
}

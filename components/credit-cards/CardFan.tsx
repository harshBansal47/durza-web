import CardArt from "@/components/credit-cards/CardArt";
import type { CreditCard } from "@/lib/credit-cards";

const TRANSFORMS = [
  "translate(-14%, 10%) rotate(-7deg)",
  "translate(-7%, 2%) rotate(-3deg)",
  "translate(0, -2%) rotate(0deg)",
  "translate(7%, 2%) rotate(3deg)",
  "translate(14%, 10%) rotate(7deg)",
];

/** Static overlapping artwork. With fewer than three images the hero stays plain. */
export default function CardFan({ cards }: { cards: CreditCard[] }) {
  const visible = cards.slice(0, 5);
  if (visible.length < 3) return null;

  return (
    <div className="relative mx-auto mt-10 h-56 w-full max-w-xl sm:h-64" aria-hidden="true">
      <div className="absolute inset-x-8 bottom-2 h-1/2 rounded-full bg-durza-soft/50 blur-2xl" />
      {visible.map((card, index) => (
        <div
          key={card.id}
          className="absolute left-1/2 top-1/2 w-[42%] max-w-[220px] -translate-x-1/2 -translate-y-1/2"
          style={{ transform: `translate(-50%, -50%) ${TRANSFORMS[index]}` }}
        >
          <CardArt card={card} variant="fan" className="w-full" />
        </div>
      ))}
    </div>
  );
}

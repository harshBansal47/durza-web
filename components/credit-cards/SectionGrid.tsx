"use client";

import { useState } from "react";
import CreditCardTile from "@/components/credit-cards/CreditCardTile";
import type { CreditCard } from "@/lib/credit-cards";

export default function SectionGrid({ cards, initial = 6 }: { cards: CreditCard[]; initial?: number }) {
  const [open, setOpen] = useState(false);
  const shown = open ? cards : cards.slice(0, initial);
  return (
    <>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((card) => (
          <CreditCardTile key={card.id} card={card} src="hub-grid" />
        ))}
      </div>
      {cards.length > initial && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-4 text-sm font-semibold text-inkblue underline underline-offset-4"
        >
          Show all {cards.length} ({cards.length - initial} more)
        </button>
      )}
    </>
  );
}

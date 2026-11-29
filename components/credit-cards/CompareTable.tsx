import { Fragment } from "react";
import CreditCardCta from "@/components/credit-cards/CreditCardCta";
import {
  FACT_GROUPS,
  FACT_LABELS,
  factsByGroup,
  humanisedFactLabel,
  type CreditCard,
  type FactGroupId,
} from "@/lib/credit-cards";

const GROUP_ORDER: FactGroupId[] = [...FACT_GROUPS.map((group) => group.id), "other"];

export default function CompareTable({ cards }: { cards: CreditCard[] }) {
  const grouped = cards.map((card) => new Map(factsByGroup(card).map((group) => [group.id, group])));
  const widths = 100 / (cards.length + 1);

  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-ledger-line bg-paper-raised">
      <table className="w-full table-fixed border-collapse text-left">
        <caption className="sr-only">Verified credit-card facts side by side</caption>
        <colgroup>
          <col style={{ width: `${widths}%` }} />
          {cards.map((card) => (
            <col key={card.id} style={{ width: `${widths}%` }} />
          ))}
        </colgroup>
        <thead>
          <tr className="border-b border-ledger-line">
            <th scope="col" className="p-3 text-xs font-semibold uppercase tracking-wide text-ink-soft sm:p-4">
              Verified detail
            </th>
            {cards.map((card) => (
              <th key={card.id} scope="col" className="min-w-0 border-l border-ledger-line p-3 sm:p-4">
                <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-soft">
                  {card.issuer.name}
                </span>
                <span className="mt-1 block break-words font-serif text-sm leading-tight text-ink">{card.name}</span>
                <CreditCardCta card={card} placement="compare" className="mt-3 w-full px-2 py-1 text-[11px]" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {GROUP_ORDER.map((groupId) => {
            const types: string[] = [];
            for (const map of grouped) {
              for (const fact of map.get(groupId)?.facts ?? []) {
                if (!types.includes(fact.fact_type)) types.push(fact.fact_type);
              }
            }
            if (!types.length) return null;
            const label = grouped.find((map) => map.get(groupId))?.get(groupId)?.label;
            return (
              <Fragment key={groupId}>
                <tr>
                  <th
                    scope="rowgroup"
                    colSpan={cards.length + 1}
                    className="border-b border-ledger-line bg-paper-alt px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-inkblue sm:px-4"
                  >
                    {label}
                  </th>
                </tr>
                {types.map((type) => (
                  <tr key={`${groupId}-${type}`}>
                    <th scope="row" className="border-b border-ledger-line px-3 py-2 align-top text-xs font-medium text-ink-soft sm:px-4">
                      {FACT_LABELS[type] ?? humanisedFactLabel(type)}
                    </th>
                    {cards.map((card, index) => {
                      const fact = grouped[index].get(groupId)?.facts.find((item) => item.fact_type === type);
                      return (
                        <td
                          key={card.id}
                          className="min-w-0 border-b border-l border-ledger-line px-3 py-2 align-top text-xs leading-5 text-ink sm:px-4"
                        >
                          <span className="block break-words">{fact?.value ?? "Not verified yet"}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

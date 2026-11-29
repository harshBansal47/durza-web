import "server-only";

import { cache } from "react";
import { api } from "@/lib/api";
import type { CreditCard, CreditCardList } from "@/lib/credit-cards";

const PAGE_SIZE = 100;

/**
 * The public API is paginated; the redesign groups, filters and sorts in
 * memory so no backend change is required. React cache de-duplicates the
 * metadata and page loads on a single render.
 */
export const listAllCreditCards = cache(async (): Promise<CreditCardList> => {
  const first = await api.listCreditCards({ skip: 0, limit: PAGE_SIZE });
  const items: CreditCard[] = [...first.items];
  for (let skip = PAGE_SIZE; skip < first.total; skip += PAGE_SIZE) {
    const page = await api.listCreditCards({ skip, limit: PAGE_SIZE });
    if (!page.items.length) break;
    items.push(...page.items);
  }
  return { items, total: first.total };
});

import "server-only";

import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api-error";
import { CREDIT_CARDS_ENABLED } from "@/lib/credit-card-flags";

/** Every page, metadata resolver and redirect shares the same off switch. */
export function requireCreditCardsFlag(): void {
  if (!CREDIT_CARDS_ENABLED) notFound();
}

/** A missing or disabled API surface is a 404, never invented placeholder data. */
export async function creditCardOrNotFound<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
}

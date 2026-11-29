import "server-only";

/**
 * Credit-card flags are deliberately server-only. There is no NEXT_PUBLIC_*
 * variant: a bundled flag would expose an off switch and invite client-side
 * route guessing. Both sides must opt in before any page or API exists.
 */
export const CREDIT_CARDS_ENABLED = process.env.CREDIT_CARDS_ENABLED === "1";
export const CREDIT_CARDS_PREVIEW = process.env.CREDIT_CARDS_PREVIEW === "1";
export const CREDIT_CARDS_PREVIEW_TOKEN = process.env.CREDIT_CARDS_PREVIEW_TOKEN ?? "";

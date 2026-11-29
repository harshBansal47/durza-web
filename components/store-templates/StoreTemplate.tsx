import type { StorePage } from "@/lib/store-pages/schema";
import GuideTemplate from "./GuideTemplate";
import LuxuryTemplate from "./LuxuryTemplate";
import ShowcaseTemplate from "./ShowcaseTemplate";
import type { StoreLive } from "./util";

/**
 * Renders a custom store page from its validated editorial StorePage.
 * `basic` is NOT handled here: the basic template is the existing ledger page (`StorePageClient`)
 * which the route renders when a store has no editorial store page.
 */
export default function StoreTemplate({ page, live }: { page: StorePage; live: StoreLive }) {
  switch (page.template) {
    case "luxury": return <LuxuryTemplate page={page} live={live} />;
    case "guide": return <GuideTemplate page={page} live={live} />;
    default: return <ShowcaseTemplate page={page} live={live} />;
  }
}

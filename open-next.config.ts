// OpenNext Cloudflare adapter configuration.
//
// Persistent incremental cache via Cloudflare R2 (free tier) so ISR/`revalidate`
// survives across Worker isolates and cold starts. R2 bucket bound as
// `NEXT_INC_CACHE_R2_BUCKET` in wrangler.toml; `NEXT_INC_CACHE_R2_PREFIX` is
// optional. No Paid dependencies.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  // Revalidate via direct writes to the cache (no separate queue worker needed).
  queue: "direct",
  // Serve fresh cached responses without hitting the app where possible.
  enableCacheInterception: true,
});

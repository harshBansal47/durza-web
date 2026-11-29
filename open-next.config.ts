// OpenNext Cloudflare adapter configuration.
//
// R2 incremental caching is intentionally disabled here because the Cloudflare
// account has not enabled R2. Next.js can run on the default cache instead.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});

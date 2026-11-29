import type {
  CouponSort,
  AutocompleteResult,
  Category,
  CouponPublic,
  DiscountType,
  EditorialContent,
  EditorialHomepage,
  EditorialType,
  CmsPage,
  NotificationPreference,
  Paginated,
  Ad,
  AdPosition,
  SavedItem,
  Store,
  StoreDestination,
  TokenPair,
  User,
  VerificationHistoryItem,
  VerifyResponse,
} from "./types";
import { getPublicApiBaseUrl } from "./api-url";
import { ApiError, apiErrorMessage } from "./api-error";
import { buildContentRef } from "./subid";
import type {
  CreditCard,
  CreditCardConfig,
  CreditCardIssuerList,
  CreditCardList,
} from "./credit-cards";

export { ApiError } from "./api-error";

/**
 * The API as the browser reaches it. Everything that builds a URL a visitor
 * follows — affiliate redirects, OAuth — uses this, so it is never the private
 * address below.
 */
const API_URL = getPublicApiBaseUrl();

/**
 * The base for server-side reads. When the Next server shares a host with the
 * API, set API_INTERNAL_URL to the private address (e.g.
 * `http://127.0.0.1:8000/api/v1`) so a render does not leave the host and come
 * straight back through the public domain.
 *
 * Deliberately a function: the env read only runs where `process.env` is real,
 * so a private address can never end up in a link the browser follows, and no
 * client bundle depends on how the bundler handles a non-public variable.
 */
function serverApiUrl(): string {
  if (typeof window !== "undefined") return API_URL;
  return process.env.API_INTERNAL_URL?.trim() || API_URL;
}

/** The API address for server-side code outside this module (route handlers). */
export function getServerApiUrl(): string {
  return serverApiUrl();
}

type FetchOptions = RequestInit & {
  /** Next.js data-cache revalidate window, in seconds. Omit to opt out of caching. */
  revalidate?: number;
  /** Optional cache tags; derived from the path when not supplied. */
  tags?: string[];
  /** Override the default API request timeout for endpoints with slower side effects. */
  timeoutMs?: number;
  /** Bearer token for authenticated endpoints. Server-only in practice. */
  token?: string | null;
};

export interface SaleSeriesResponse {
  series: string;
  title?: string;
  description?: string;
  edition: string;
  year?: number;
  lifecycle_status?: string;
  start_at?: string | null;
  end_at?: string | null;
  dates_confirmed?: boolean;
  coupons?: CouponPublic[];
}

export interface SaleEditionResponse {
  series: string;
  title?: string;
  edition: string;
  year?: number;
  lifecycle_status: string;
  dates_confirmed: boolean;
  start_at?: string | null;
  end_at?: string | null;
  content_ref?: string;
  coupons?: CouponPublic[];
}

/**
 * Default upper bound for API calls. Slower operations with external side
 * effects can override it, while resilient reads can fail without stalling a
 * whole page render.
 */
const REQUEST_TIMEOUT_MS = 8000;

function timeoutSignal(timeoutMs = REQUEST_TIMEOUT_MS): AbortSignal | undefined {
  // AbortSignal.timeout is missing from older WebViews (the Capacitor apps).
  return typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
    ? AbortSignal.timeout(timeoutMs)
    : undefined;
}

function cacheTagsForPath(path: string): string[] {
  if (path.startsWith("/editorial")) {
    // content_type can contain an underscore (`store_page`); a detail URL such
    // as /editorial/store_page/store-asus has no query string at all.
    const match = path.match(/content_type=([a-z_-]+)/) ?? path.match(/^\/editorial\/([a-z_-]+)\//);
    return match ? ["editorial", `editorial:${match[1]}`] : ["editorial"];
  }
  if (path.startsWith("/coupons")) {
    const match = path.match(/^\/coupons\/by-slug\/([^?]+)/);
    return match ? ["catalogue", `offer:${decodeURIComponent(match[1])}`] : ["catalogue"];
  }
  if (path.startsWith("/stores")) {
    const match = path.match(/^\/stores\/by-slug\/([^/?]+)/);
    return match ? ["catalogue", `store:${decodeURIComponent(match[1])}`] : ["catalogue", "stores"];
  }
  if (path.startsWith("/categories") || path.startsWith("/sales")) return ["catalogue"];
  return ["catalogue"];
}

async function apiFetch<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const { revalidate, tags, token, headers, timeoutMs, ...rest } = options;
  if (typeof window !== "undefined") {
    if (token) {
      throw new ApiError("Authenticated API requests must run on the server.", 0);
    }
    const { clientHttp, clientApiUrl, clientRequestConfig } = await import("./client-http");
    const requestHeaders = new Headers(headers);
    if (rest.body) requestHeaders.set("Content-Type", "application/json");

    const response = await clientHttp.request<T>({
      url: clientApiUrl(path),
      method: rest.method ?? "GET",
      data: rest.body,
      headers: Object.fromEntries(requestHeaders.entries()),
      ...clientRequestConfig(rest.signal ?? undefined, {
        timeoutMs,
        credentials: rest.credentials,
        cache: rest.cache,
      }),
    });
    return response.data;
  }

  const base = serverApiUrl();
  const res = await fetch(`${base}${path}`, {
    ...rest,
    signal: rest.signal ?? timeoutSignal(timeoutMs),
    headers: {
      ...(rest.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    // Server Components: cache briefly so a busy listing page doesn't hammer
    // the API on every request, but stay close to real-time for verify counts.
    next: revalidate !== undefined ? { revalidate, tags: tags ?? cacheTagsForPath(path) } : undefined,
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new ApiError(extractDetail(body) || res.statusText, res.status);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

/** FastAPI puts the human-readable reason in `detail`, sometimes as a list. */
function extractDetail(body: string): string {
  return body ? apiErrorMessage(body, body.slice(0, 300)) : "";
}

/** Serialises params into a query string, dropping empty values. */
function qs(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (item !== undefined && item !== null && item !== "") search.append(key, String(item));
      }
    } else if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}

export interface CouponListParams {
  store_id?: string;
  category_id?: string;
  store_ids?: string[];
  category_ids?: string[];
  search?: string;
  active_only?: boolean;
  sort?: CouponSort;
  discount_type?: DiscountType;
  /** true = a code the shopper types, false = an auto-applied deal. */
  has_code?: boolean;
  /** true = somebody has confirmed it at least once. */
  verified?: boolean;
  /** 0..1; offers with no reports at all are excluded, whatever the value. */
  min_success_rate?: number;
  /** Only coupons that really expire within this many days. */
  expires_within_days?: number;
  /** Only coupons confirmed within this many hours. `total` is then an exact count. */
  verified_within_hours?: number;
  skip?: number;
  limit?: number;
  [key: string]: string | number | boolean | string[] | undefined;
}

export interface StoreListParams {
  search?: string;
  country_code?: string;
  skip?: number;
  limit?: number;
  [key: string]: string | number | boolean | undefined;
}

export interface AffiliateCampaignListParams {
  search?: string;
  category?: string;
  country?: string;
  skip?: number;
  limit?: number;
  [key: string]: string | number | undefined;
}

function goQuery(src?: string, contentRef?: string): string {
  const parts: string[] = [];
  if (src) parts.push(`src=${encodeURIComponent(src)}`);
  if (contentRef) parts.push(`content_ref=${encodeURIComponent(contentRef)}`);
  return parts.length ? `?${parts.join("&")}` : "";
}

/** Static SEO pages: long window, kept fresh by on-demand tag invalidation. */
export const STATIC_REVALIDATE = 21600;
/** Volatile listings: short window, canonical URL only (filters are client-side). */
export const VOLATILE_REVALIDATE = 1800;

/** Set once the API answers 404/405 for /search/suggest; see `api.autocomplete`. */
let suggestRouteMissing = false;
/** Test hook. */
export function resetSuggestProbe() {
  suggestRouteMissing = false;
}

export type ImpressionBody = {
  coupon_id: string;
  merchant_id: string;
  page_type: string;
  page_id?: string;
  list_id?: string;
  position: number;
  ranking_version?: string;
  ranking_score?: number | null;
  source?: string;
  referrer?: string;
  device_type?: string;
  country?: string;
  sponsored?: boolean;
};

export const api = {
  // ---- Public catalogue -------------------------------------------------

  listCoupons: (params: CouponListParams = {}, revalidate = VOLATILE_REVALIDATE) =>
    apiFetch<Paginated<CouponPublic>>(`/coupons${qs(params)}`, { revalidate }),

  getCouponBySlug: (slug: string) =>
    apiFetch<CouponPublic>(`/coupons/by-slug/${encodeURIComponent(slug)}`, { revalidate: STATIC_REVALIDATE }),

  /**
   * Live vote counts for one coupon, never cached. The coupon page itself is
   * cached for five minutes, so the counts baked into it can be stale; the vote
   * widget asks again once it is on screen.
   */
  getCouponStats: (couponId: string, opts: { signal?: AbortSignal } = {}) =>
    apiFetch<CouponPublic>(`/coupons/${couponId}`, { cache: "no-store", signal: opts.signal }),

  /** Account pages hold coupon ids (from /me/saved-coupons), not slugs. */
  getCouponById: (couponId: string) =>
    apiFetch<CouponPublic>(`/coupons/${couponId}`, { revalidate: STATIC_REVALIDATE }),

  /**
   * Affiliate URLs are only ever resolved by the server-side /go redirect.
   * `src` tags which surface sent the click ("coupon-page", "sticky-bar", ...);
   * the backend only accepts short lowercase tags and files anything else as "unknown".
   */
  goUrl: (couponId: string, src?: string, contentRef?: string) =>
    `${API_URL}/coupons/${couponId}/go${goQuery(src ?? "site", contentRef ?? buildContentRef(src ?? "site", undefined, couponId))}`,

  /** Live sponsored placements (the backend already enforces the booked window). */
  listAds: (params: { position?: AdPosition; limit?: number } = {}) =>
    apiFetch<Paginated<Ad>>(`/ads${qs(params)}`, { revalidate: STATIC_REVALIDATE }),

  /** Tracked redirect to an advertiser. The advertiser URL is never in API JSON. */
  adGoUrl: (adId: string, src?: string, contentRef?: string) => `${API_URL}/ads/${adId}/go${goQuery(src, contentRef)}`,

  /** Tracked redirect for an affiliate campaign; the destination remains backend-only. */
  vcommissionCampaignGoUrl: (campaignId: string, src?: string, contentRef?: string) =>
    `${API_URL}/vcommission/campaigns/${encodeURIComponent(campaignId)}/go${goQuery(src ?? "campaign-catalog", contentRef ?? buildContentRef(src ?? "campaign-catalog", undefined, campaignId))}`,

  verifyCoupon: (couponId: string, worked: boolean, note?: string) =>
    apiFetch<VerifyResponse>(`/coupons/${couponId}/verify`, {
      method: "POST",
      body: JSON.stringify({ worked, ...(note ? { note } : {}) }),
      cache: "no-store",
    }),

  recordImpression: (body: ImpressionBody) =>
    import("./client-http").then(async ({ clientHttp, clientApiUrl, clientRequestConfig }) => {
      const response = await clientHttp.post(
        clientApiUrl("/analytics/impression"),
        body,
        {
          ...clientRequestConfig(undefined, { credentials: "include", cache: "no-store" }),
          validateStatus: () => true,
        },
      );
      if (response.status < 200 || response.status >= 300) {
        throw new ApiError("impression failed", response.status);
      }
    }),

  /** Many impressions in one request. Resolves with the HTTP status (never throws on 4xx/5xx),
   *  so the caller can tell "API predates the batch route" (404/405) from a real failure. */
  recordImpressions: (impressions: ImpressionBody[], opts: { keepalive?: boolean } = {}) =>
    import("./client-http").then(async ({ clientHttp, clientApiUrl, clientRequestConfig }) => {
      const response = await clientHttp.post(
        clientApiUrl("/analytics/impressions"),
        { impressions },
        {
          ...clientRequestConfig(undefined, {
            credentials: "include",
            cache: "no-store",
            keepalive: opts.keepalive,
          }),
          validateStatus: () => true,
        },
      );
      return response.status;
    }),

  getCouponVerificationHistory: (couponId: string, limit = 50) =>
    apiFetch<VerificationHistoryItem[]>(`/coupons/${couponId}/verification-history${qs({ limit })}`, {
      revalidate: STATIC_REVALIDATE,
    }),

  listStores: (params: StoreListParams = {}) =>
    apiFetch<Paginated<Store>>(`/stores${qs(params)}`, { revalidate: STATIC_REVALIDATE }),

  getStoreById: (storeId: string) => apiFetch<Store>(`/stores/${storeId}`, { revalidate: STATIC_REVALIDATE }),

  getStoreBySlug: (slug: string) =>
    apiFetch<Store>(`/stores/by-slug/${encodeURIComponent(slug)}`, { revalidate: STATIC_REVALIDATE }),

  /** Banner creatives for this store's connected affiliate programs. Empty when none are matched or all are unsuitable — the store page hides the slot. */
  getStoreCreatives: (slug: string, limit = 2) =>
    apiFetch<import("./types").StoreCreative[]>(
      `/stores/by-slug/${encodeURIComponent(slug)}/creatives?limit=${limit}`,
      { revalidate: STATIC_REVALIDATE },
    ),

  getStoreDestination: (slug: string, params?: { skip?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.skip) qs.set("skip", String(params.skip));
    if (params?.limit) qs.set("limit", String(params.limit));
    const q = qs.toString();
    return apiFetch<StoreDestination>(`/stores/by-slug/${encodeURIComponent(slug)}/destination${q ? `?${q}` : ""}`, {
      revalidate: STATIC_REVALIDATE,
    });
  },


  listEditorial: (
    params: { content_type?: EditorialType; skip?: number; limit?: number } = {},
  ) => apiFetch<Paginated<EditorialContent>>(`/editorial${qs(params)}`, { revalidate: STATIC_REVALIDATE }),

  /** Live collection items after referenced offers are filtered out (Phase 2 T4). */
  getCollectionLiveItems: (slug: string) =>
    apiFetch<{ items: Record<string, unknown>[]; needs_attention: boolean }>(
      `/editorial/collection/${encodeURIComponent(slug)}/items`,
      { revalidate: 1800 },
    ),

  getEditorial: (contentType: EditorialType, slug: string) =>
    apiFetch<EditorialContent>(
      `/editorial/${contentType}/${encodeURIComponent(slug)}`,
      { revalidate: STATIC_REVALIDATE },
    ),

  /** No-store read for the content system preview (always fresh; no Next data-cache). */
  getEditorialFresh: (contentType: EditorialType, slug: string) =>
    apiFetch<EditorialContent>(
      `/editorial/${contentType}/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    ),

  listEditorialFresh: (
    params: { content_type?: EditorialType; skip?: number; limit?: number } = {},
  ) => apiFetch<Paginated<EditorialContent>>(`/editorial${qs(params)}`, { cache: "no-store" }),

  getEditorialHomepage: () =>
    apiFetch<EditorialHomepage>("/editorial/homepage", { revalidate: STATIC_REVALIDATE }),

  listSales: () => apiFetch<{ slug: string; title: string }[]>(`/sales`, { revalidate: STATIC_REVALIDATE }),
  getSaleSeries: (series: string) =>
    apiFetch<SaleSeriesResponse>(`/sales/${encodeURIComponent(series)}`, { revalidate: STATIC_REVALIDATE }),
  getSaleEdition: (series: string, edition: string) =>
    apiFetch<SaleEditionResponse>(
      `/sales/${encodeURIComponent(series)}/${encodeURIComponent(edition)}`,
      { revalidate: STATIC_REVALIDATE },
    ),

  /** ISO 3166-1 alpha-2 codes Durza currently serves. */
  listMarkets: () => apiFetch<string[]>(`/stores/markets`, { revalidate: STATIC_REVALIDATE }),

  listCategories: (params: { parent_id?: string; limit?: number; skip?: number; live_only?: boolean } = {}) =>
    apiFetch<Paginated<Category>>(`/categories${qs(params)}`, { revalidate: STATIC_REVALIDATE }),

  getCategoryBySlug: (slug: string) =>
    apiFetch<Category>(`/categories/by-slug/${encodeURIComponent(slug)}`, { revalidate: STATIC_REVALIDATE }),

  getPageBySlug: (slug: string) => apiFetch<CmsPage>(`/pages/by-slug/${encodeURIComponent(slug)}`, { revalidate: STATIC_REVALIDATE }),

  // ---- Autocomplete (no cache, abortable) -------------------------------

  autocompleteStores: (query: string, limit = 10) =>
    apiFetch<string[]>(`/stores/autocomplete${qs({ q: query, limit })}`, { cache: "no-store" }),

  autocompleteCategories: (query: string, limit = 10) =>
    apiFetch<string[]>(`/categories/autocomplete${qs({ q: query, limit })}`, { cache: "no-store" }),

  /**
   * Type-ahead across stores, categories and products. Always runs uncached and
   * takes an AbortSignal so stale keystrokes can be dropped.
   */
  autocomplete: async (
    query: string,
    opts: { limit?: number; signal?: AbortSignal } = {},
  ): Promise<AutocompleteResult> => {
    const { limit = 5, signal } = opts;
    const none: AutocompleteResult = { stores: [], categories: [], products: [] };

    // One request for all three groups. If the API predates /search/suggest (frontend
    // deployed first), fall back to the three separate calls and stop asking.
    if (!suggestRouteMissing) {
      try {
        return await apiFetch<AutocompleteResult>(`/search/suggest${qs({ q: query, limit })}`, {
          cache: "no-store",
          signal,
        });
      } catch (error) {
        const missing = error instanceof ApiError && (error.status === 404 || error.status === 405);
        if (!missing) return none; // as before, a failed lookup is an empty one, never a throw
        suggestRouteMissing = true;
      }
    }

    const run = (path: string) => apiFetch<string[]>(`${path}${qs({ q: query, limit })}`, { cache: "no-store", signal });
    const [stores, categories] = await Promise.allSettled([
      run("/stores/autocomplete"),
      run("/categories/autocomplete"),
    ]);

    return {
      stores: stores.status === "fulfilled" ? stores.value : [],
      categories: categories.status === "fulfilled" ? categories.value : [],
      products: [],
    };
  },

  // ---- Auth -------------------------------------------------------------

  /** Ask the backend for a passwordless email sign-in code. */
  requestEmailOtp: (email: string) =>
    apiFetch<{ message: string }>("/auth/email/request", {
      method: "POST",
      body: JSON.stringify({ email }),
      cache: "no-store",
      timeoutMs: 60_000,
    }),

  /** Exchange a six-digit sign-in code for a token pair. */
  verifyEmailOtp: (email: string, code: string) =>
    apiFetch<TokenPair>("/auth/email/verify", {
      method: "POST",
      body: JSON.stringify({ email, code }),
      cache: "no-store",
    }),

  /** Start Google OAuth: returns the URL the browser should visit. */
  googleLoginUrl: (returnTo = "/account") =>
    `${API_URL}/auth/google?redirect=${encodeURIComponent(returnTo)}`,

  /** Revoke the current session and every token issued before the logout. */
  logout: (token: string) =>
    apiFetch<void>("/auth/logout", {
      method: "POST",
      token,
      cache: "no-store",
    }),

  refresh: (refresh_token: string) =>
    apiFetch<TokenPair>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token }),
      cache: "no-store",
    }),

  me: (token: string) => apiFetch<User>("/auth/me", { token, cache: "no-store" }),

  /** Self-service profile edit: display name. */
  updateMe: (token: string, patch: { full_name?: string | null }) =>
    apiFetch<User>("/auth/me", {
      method: "PATCH",
      token,
      body: JSON.stringify(patch),
      cache: "no-store",
    }),

  // ---- Account (/me) ----------------------------------------------------

  listSavedStores: (token: string) => apiFetch<SavedItem[]>("/me/saved-stores", { token, cache: "no-store" }),

  saveStore: (token: string, storeId: string) =>
    apiFetch<{ status: string }>(`/me/saved-stores/${storeId}`, { method: "POST", token, cache: "no-store" }),

  unsaveStore: (token: string, storeId: string) =>
    apiFetch<void>(`/me/saved-stores/${storeId}`, { method: "DELETE", token, cache: "no-store" }),

  /** Turn off alert email with the signed token from an email. No session needed. */
  unsubscribeByToken: (token: string) =>
    apiFetch<void>("/auth/unsubscribe-email", {
      method: "POST",
      body: JSON.stringify({ token }),
      cache: "no-store",
    }),

  listSavedCoupons: (token: string) => apiFetch<SavedItem[]>("/me/saved-coupons", { token, cache: "no-store" }),

  saveCoupon: (token: string, couponId: string) =>
    apiFetch<{ status: string }>(`/me/saved-coupons/${couponId}`, { method: "POST", token, cache: "no-store" }),

  unsaveCoupon: (token: string, couponId: string) =>
    apiFetch<void>(`/me/saved-coupons/${couponId}`, { method: "DELETE", token, cache: "no-store" }),

  getNotificationPreferences: (token: string) =>
    apiFetch<NotificationPreference>("/me/notification-preferences", { token, cache: "no-store" }),

  updateNotificationPreferences: (
    token: string,
    patch: Partial<Pick<NotificationPreference, "email_enabled">>,
  ) =>
    apiFetch<NotificationPreference>("/me/notification-preferences", {
      method: "PATCH",
      token,
      body: JSON.stringify(patch),
      cache: "no-store",
    }),

  /** Permanently delete the current user's account. */
  deleteAccount: (token: string, confirmEmail: string) =>
    apiFetch<void>("/auth/me", {
      method: "DELETE",
      token,
      body: JSON.stringify({ confirm_email: confirmEmail }),
      cache: "no-store",
    }),

  // ---- Credit cards: publication-safe DTOs only --------------------------
  // The tracking URL is never returned by these endpoints, so it is never
  // available to a browser, a cache, or a rendered page.

  getCreditCardConfig: (opts: { revalidate?: number; cache?: RequestCache } = {}) =>
    apiFetch<CreditCardConfig>("/credit-cards/config", {
      revalidate: opts.cache === "no-store" ? undefined : (opts.revalidate ?? 300),
      cache: opts.cache,
    }),

  listCreditCards: (params: { skip?: number; limit?: number } = {}, revalidate = 300) =>
    apiFetch<CreditCardList>(`/credit-cards/cards${qs(params)}`, { revalidate }),

  getCreditCard: (slug: string) =>
    apiFetch<CreditCard>(`/credit-cards/cards/${encodeURIComponent(slug)}`, {
      revalidate: 300,
    }),

  listCreditCardIssuers: () => apiFetch<CreditCardIssuerList>("/credit-cards/issuers", { revalidate: 300 }),

  listIssuerCreditCards: (slug: string, params: { skip?: number; limit?: number } = {}) =>
    apiFetch<CreditCardList>(
      `/credit-cards/issuers/${encodeURIComponent(slug)}/cards${qs(params)}`,
      { revalidate: 300 },
    ),

  /** Server-only preview request; the shared secret is never sent to clients. */
  getCreditCardPreview: (slug: string, previewToken: string) =>
    apiFetch<CreditCard>(`/credit-cards/preview/${encodeURIComponent(slug)}`, {
      headers: { "X-Preview-Token": previewToken },
      cache: "no-store",
    }),

};

export { extractDetail };
export default api;
/* ------------------------------------------------------------------ */
/* Resilient wrappers                                                   */
/* ------------------------------------------------------------------ */

/**
 * Public-catalogue reads that must never take a page down with them.
 *
 * A storefront that 500s because the API had a bad minute is worse than one
 * that renders with an empty section, and a static build must not need a live
 * API to succeed. Every wrapper here degrades to an empty result instead of
 * throwing. Authenticated calls deliberately do NOT appear here — a failed
 * account read should surface as an error state, not as "you have no saved
 * items".
 */

/** Element type is preserved so callers still get the right shape on success. */
function orEmpty<T>(promise: Promise<Paginated<T>>): Promise<Paginated<T>> {
  return promise.catch(() => ({ items: [], total: 0, skip: 0, limit: 0 }));
}

function orNull<T>(promise: Promise<T>): Promise<T | null> {
  return promise.catch(() => null);
}

function orEmptyArray<T>(promise: Promise<T[]>): Promise<T[]> {
  return promise.catch(() => []);
}

/**
 * Detail-page reads, where "missing" and "unknown" must not look alike.
 *
 * `resilient.*` turns every failure into null, which is right for a section of a page but
 * wrong for the record the page is *about*: the caller answers null with `notFound()`, and
 * these pages are cached for minutes, so one API hiccup became a cached 404 that crawlers
 * saw. Here only a real 404 is null. Any other failure throws, so Next keeps serving the last
 * good copy of the page (or shows the error boundary on a first render) and nothing wrong is
 * cached.
 */
function orNotFound<T>(promise: Promise<T>): Promise<T | null> {
  return promise.catch((error: unknown) => {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  });
}

export const lookup = {
  getStoreDestination: (slug: string, params?: { skip?: number; limit?: number }) => orNotFound(api.getStoreDestination(slug, params)),
  getCategoryBySlug: (slug: string) => orNotFound(api.getCategoryBySlug(slug)),
  getCouponBySlug: (slug: string) => orNotFound(api.getCouponBySlug(slug)),
};

export const resilient = {
  listCoupons: (params: CouponListParams = {}, revalidate = VOLATILE_REVALIDATE) =>
    orEmpty(api.listCoupons(params, revalidate)),
  getCouponBySlug: (slug: string) => orNull(api.getCouponBySlug(slug)),
  getCouponById: (couponId: string) => orNull(api.getCouponById(couponId)),
  listStores: (params: StoreListParams = {}) => orEmpty(api.listStores(params)),
  listAds: (params: { position?: AdPosition; limit?: number } = {}) =>
    orEmpty(api.listAds(params)),
  getStoreBySlug: (slug: string) => orNull(api.getStoreBySlug(slug)),
  getStoreCreatives: (slug: string, limit = 2) => orEmptyArray(api.getStoreCreatives(slug, limit)),
  getStoreDestination: (slug: string, params?: { skip?: number; limit?: number }) => orNull(api.getStoreDestination(slug, params)),
  getStoreById: (storeId: string) => orNull(api.getStoreById(storeId)),
  listMarkets: () => orEmptyArray(api.listMarkets()),
  listCategories: (params: { parent_id?: string; limit?: number; skip?: number; live_only?: boolean } = {}) =>
    orEmpty(api.listCategories(params)),
  getCategoryBySlug: (slug: string) => orNull(api.getCategoryBySlug(slug)),
  getPageBySlug: (slug: string) => orNull(api.getPageBySlug(slug)),
  getCouponVerificationHistory: (couponId: string, limit = 50) =>
    orEmptyArray(api.getCouponVerificationHistory(couponId, limit)),
  listEditorial: (params: { content_type?: EditorialType; skip?: number; limit?: number } = {}) =>
    orEmpty(api.listEditorial(params)),
  getEditorial: (contentType: EditorialType, slug: string) =>
    orNull(api.getEditorial(contentType, slug)),
  getEditorialHomepage: () =>
    orNull(api.getEditorialHomepage()),
  listSales: () => orEmptyArray(api.listSales()),
  getSaleSeries: (series: string) => orNull(api.getSaleSeries(series)),
  getSaleEdition: (series: string, edition: string) => orNull(api.getSaleEdition(series, edition)),
};

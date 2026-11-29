import { NextResponse, type NextRequest } from "next/server";
import { getServerApiUrl } from "@/lib/api";
import { CREDIT_CARDS_ENABLED } from "@/lib/credit-card-flags";
import { cardSrc } from "@/lib/credit-cards";

export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
} as const;

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const ALLOWED_HOST = "linkzip.in";

function notFound(): NextResponse {
  return new NextResponse(null, { status: 404, headers: HEADERS });
}

function outbound(location: string): NextResponse {
  // Null body: the tracking URL must never be embedded in HTML or client data.
  return new NextResponse(null, {
    status: 302,
    headers: { ...HEADERS, Location: location },
  });
}

function isAllowedDestination(value: string | null): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === ALLOWED_HOST;
  } catch {
    return false;
  }
}

function visitorIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip") || null;
}

/**
 * GET-only neutral redirect for credit cards. The backend owns the stored
 * tracking URL, validates publication state and logs the click; this handler
 * only relays an approved Location. There is deliberately no fallback target:
 * unknown, draft, disabled and invalid cards all return 404.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  if (!CREDIT_CARDS_ENABLED) return notFound();
  const { slug } = await params;
  if (!/^[a-z0-9_-]{1,80}$/.test(slug)) return notFound();

  const query = new URLSearchParams({ src: cardSrc(request.nextUrl.searchParams.get("src")) });
  const headers: Record<string, string> = {};
  const userAgent = request.headers.get("user-agent");
  if (userAgent) headers["user-agent"] = userAgent;
  const ip = visitorIp(request);
  if (ip) headers["x-forwarded-for"] = ip;

  try {
    const response = await fetch(
      `${getServerApiUrl()}/credit-cards/cards/${encodeURIComponent(slug)}/go?${query}`,
      { headers, redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(4000) },
    );
    const location = response.headers.get("location");
    if (REDIRECT_STATUSES.has(response.status) && isAllowedDestination(location)) {
      return outbound(location);
    }
  } catch {
    // A failed redirect is a dead card link, not a reason to invent a target.
  }
  return notFound();
}

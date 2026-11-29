/**
 * Server-only adapter that turns Durza's two existing content systems into one
 * list of discoverable editorial items for topic hubs and the homepage.
 *
 * Nothing here introduces new content. It only reads published editorial rows
 * served by /api/v1/editorial and normalizes them into DiscoverableContent.
 */

import "server-only";

import { api } from "@/lib/api";
import { editorialPath } from "@/lib/editorial-path";
import { getGuideCoverImage } from "@/lib/guide-cover";
import {
  classifyCategory,
  classifyText,
  type DiscoverableContent,
  type TopicId,
} from "@/lib/topics";
import type { EditorialContent } from "@/lib/types";

function fromEditorial(content: EditorialContent): DiscoverableContent | null {
  // Store pages are editorial rows for storage only; their own route/template
  // owns the URL. Never let one leak into topic hubs or the homepage feed.
  if (content.content_type === "store_page" || !content.is_indexable) return null;
  const structured = (content.structured_data ?? {}) as Record<string, unknown>;
  const declaredCategory = typeof structured.category === "string" ? structured.category : null;
  const topicId = classifyCategory(declaredCategory)
    ?? classifyText(`${content.title} ${content.summary ?? ""}`);
  if (!topicId) return null;

  return {
    id: `editorial-${content.id}`,
    topicId,
    contentType: content.content_type,
    title: content.title,
    summary: content.summary ?? "",
    href: editorialPath(content),
    heroImage: getGuideCoverImage({
      slug: content.slug,
      title: content.title,
      summary: content.summary ?? "",
      category: declaredCategory ?? "Editorial",
      image: content.hero_image_url,
    }),
    updatedAt: content.updated_at || content.published_at || null,
    authorName: content.author_name ?? null,
    priority: 5,
    hasMethod:
      content.content_type === "guide" ? typeof structured.methodology === "string" : content.content_blocks.length > 0,
    hasFaq:
      content.faqs.length > 0 ||
      content.content_blocks.some(
        (block) =>
          Boolean(block) &&
          typeof block === "object" &&
          (block as { type?: unknown }).type === "faq" &&
          Array.isArray((block as { items?: unknown }).items) &&
          ((block as { items: unknown[] }).items.length > 0),
      ),
  };
}

async function fetchAllEditorial(): Promise<EditorialContent[]> {
  const items: EditorialContent[] = [];
  // The editorial API caps `limit` at 100; paginate so every DB guide reaches
  // topic hubs and the homepage.
  for (let skip = 0; ; skip += 100) {
    const page = await api.listEditorial({ skip, limit: 100 });
    items.push(...page.items);
    if (page.items.length < 100) break;
  }
  return items;
}

/** All discoverable editorial items come from PostgreSQL via the editorial API. */
export async function discoverableContent(): Promise<DiscoverableContent[]> {
  try {
    return (await fetchAllEditorial())
      .map(fromEditorial)
      .filter((item): item is DiscoverableContent => item !== null);
  } catch {
    // A backend outage must never blank the editorial layer.
    return [];
  }
}

export function contentForTopic(items: DiscoverableContent[], topicId: TopicId): DiscoverableContent[] {
  return items.filter((item) => item.topicId === topicId);
}

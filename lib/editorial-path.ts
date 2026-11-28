import type { EditorialContent } from "./types";

export function editorialPath(content: Pick<EditorialContent, "content_type" | "slug">): string {
  // Store-page rows are editorial records for storage only. Their public URL is
  // owned by /stores/[slug] — never /store_pages/… or an editorial template.
  if (content.content_type === "store_page") {
    return `/stores/${content.slug.replace(/^store-/, "")}`;
  }
  const segment = content.content_type === "comparison" ? "compare" : `${content.content_type}s`;
  return `/${segment}/${content.slug}`;
}

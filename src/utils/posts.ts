import type { CollectionEntry } from "astro:content";

export const HOME_POST_LIMIT = 10;

type Post = CollectionEntry<"blog">;

// Collection order can differ between dev and build when two posts share a date.
export function newestFirst(a: Post, b: Post) {
  return b.data.date.valueOf() - a.data.date.valueOf() || b.id.localeCompare(a.id, "en");
}

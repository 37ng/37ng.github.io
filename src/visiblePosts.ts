import { getCollection } from "astro:content";

export function visiblePosts() {
  return getCollection(
    "posts",
    ({ data }) => import.meta.env.DEV || !data.draft,
  );
}

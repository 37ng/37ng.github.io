import type { CollectionEntry } from "astro:content";

export type Stage = Pick<
  CollectionEntry<"posts">["data"],
  "title" | "description" | "date" | "color" | "stageTone"
> & {
  id: string;
  stageImage?: string;
  heroImage?: string;
};

const POST_ORDER = ["draft", "prologue", "bitcoin"];

export function sortCurated<T extends { id: string }>(
  posts: T[],
  order: readonly string[] = POST_ORDER,
): T[] {
  const rank = (id: string) => {
    const index = order.indexOf(id);
    return index < 0 ? order.length : index;
  };
  return posts.toSorted((a, b) => rank(a.id) - rank(b.id));
}

export const cardNo = (i: number) => String(i).padStart(3, "0");

export function landingStage(stages: Pick<Stage, "id">[]) {
  return (
    stages.find((stage) => stage.id === "bitcoin")?.id ?? stages[0]?.id ?? ""
  );
}

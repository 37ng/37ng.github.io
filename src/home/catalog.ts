import type { CollectionEntry } from "astro:content";

export type Stage = Pick<
  CollectionEntry<"posts">["data"],
  "title" | "description" | "date" | "color" | "stageTone"
> & {
  id: string;
  stageImage?: string;
  heroImage?: string;
};

const CURATED_ORDER: string[] = ["prologue", "bitcoin", "rust-vecdb"];

const rankOf = (id: string) => {
  const rank = CURATED_ORDER.indexOf(id);
  return rank === -1 ? CURATED_ORDER.length : rank;
};

export function sortCurated<T extends { id: string; date: string }>(
  posts: T[],
): T[] {
  return [...posts].sort(
    (a, b) =>
      rankOf(a.id) - rankOf(b.id) ||
      new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}

export const cardNo = (i: number) => String(i).padStart(3, "0");

export function landingStage(stages: Pick<Stage, "id">[]) {
  return (
    stages.find((stage) => stage.id === "bitcoin")?.id ?? stages[0]?.id ?? ""
  );
}

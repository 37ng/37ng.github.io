import { visiblePosts } from "../visiblePosts";
import { getImage } from "astro:assets";
import { sortCurated, type Stage } from "./catalog";

const CARD_WIDTH = 480;

async function cardSrc(image: ImageMetadata | undefined) {
  if (!image) return undefined;
  const thumbnail = await getImage({
    src: image,
    format: "webp",
    width: Math.min(CARD_WIDTH, image.width),
  });
  return thumbnail.src;
}

export async function loadStages(): Promise<Stage[]> {
  const featured = (await visiblePosts()).filter((post) => post.data.feat);
  const unordered = await Promise.all(
    featured.map(async (post) => ({
      id: post.id,
      title: post.data.title,
      description: post.data.description,
      date: post.data.date,
      color: post.data.color,
      stageTone: post.data.stageTone,
      heroImage: await cardSrc(post.data.stageImage),
      stageImage: post.data.stageImage?.src,
    })),
  );
  return sortCurated(unordered);
}

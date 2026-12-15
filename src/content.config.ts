import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const posts = defineCollection({
  loader: glob({
    pattern: "**/*.mdx",
    base: "./src/posts",
    generateId: ({ entry }) =>
      entry
        .replace(/\.mdx$/, "")
        .replace(/\/index$/, "")
        .replace(/^\d+-/, ""),
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string().optional(),
      date: z.string(),
      updated: z.string().optional(),
      draft: z.boolean().default(false),
      feat: z.boolean().default(false),
      tags: z.array(z.string()).default([]),
      stageImage: image().optional(),
      stageTone: z.enum(["dark", "light"]).default("dark"),
      color: z.string().optional(),
      github: z.url().optional(),
    }),
});

export const collections = { posts };

// The documentation: Markdown under src/docs, one file a page. Its place in the menu is src/docs/menu.ts's.
import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";
import { z } from "astro/zod";
export const collections = {
  docs: defineCollection({
    loader: glob({ pattern: "**/*.md", base: "./src/docs" }),
    schema: z.object({
      title: z.string(),
      /** The page in a sentence or two: under its title, in search, and to search engines. */
      lead: z.string(),
    }),
  }),
};

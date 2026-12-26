// doze-dev.com, rebuilt from the positioning brief and the sitemap. Plain Astro pages; the facts on generated pages
// (modules, AWS compatibility, doze-broker's benchmarks) come from the sibling repositories via scripts/sources.ts.
import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://doze-dev.com",
  trailingSlash: "always",
  integrations: [sitemap()],
  // Code is coloured by src/lib/highlight.ts, on every page alike.
  markdown: { syntaxHighlight: false },
  devToolbar: { enabled: false },
});

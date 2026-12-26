// The recipes, as `bun run recipes` copied them from doze-examples: each one's words, blocks, files, and its last try.
import type { MarkdownInstance } from "astro";
import tried from "../recipes/tried.json";

export type Way = { way: "container" | "installed"; why?: string; install?: string; connect?: Record<string, string>; page?: { block: string; at?: string; path?: string } };
type Front = {
  title: string;
  line: string;
  category: string;
  homepage: string;
  docs: string;
  ports: Record<string, string>;
  login?: string;
  ways: Way[];
  files?: string[];
  goes_well_with?: string[];
  also?: string[];
  picture?: string;
};
export type Recipe = Front & { name: string; block: Record<Way["way"], string>; text: Record<string, string>; parts: Record<string, string>; tried: { date: string; ways: Record<string, string> } };

/** The kinds, in the order the pages have them. */
export const kinds: [string, string][] = [
  ["databases", "Databases"],
  ["caches and queues", "Caches and queues"],
  ["search", "Search"],
  ["email", "Email"],
  ["sign-in", "Sign-in"],
  ["monitoring", "Monitoring"],
  ["workflows", "Workflows"],
  ["ai", "AI"],
  ["admin tools", "Admin tools"],
  ["webhooks", "Webhooks"],
];

const words = import.meta.glob<MarkdownInstance<Front>>("../recipes/*/recipe.md", { eager: true });
const raw = import.meta.glob<string>("../recipes/**/*.{hcl,yml,yaml,json,conf}", { eager: true, query: "?raw", import: "default" });

export const recipes: Recipe[] = await Promise.all(
  Object.entries(words).map(async ([path, md]) => {
    const name = path.split("/").at(-2)!;
    const file = (f: string) => raw[`../recipes/${name}/${f}`]?.trimEnd();
    // The site's own pages are written with their whole address there, so that they work on GitHub too.
    const html = (await md.compiledContent()).replaceAll('href="https://doze-dev.com/', 'href="/');
    const parts = Object.fromEntries(html.split(/<h2[^>]*>/).slice(1).map((p) => p.split("</h2>") as [string, string]));
    return {
      ...md.frontmatter,
      name,
      parts,
      block: { container: file("doze.hcl"), installed: file("installed/doze.hcl") },
      text: Object.fromEntries((md.frontmatter.files ?? []).map((f) => [f, file(f)])),
      tried: (tried as Record<string, Recipe["tried"]>)[name],
    };
  }),
);
recipes.sort((a, b) => a.title.localeCompare(b.title));

export const recipe = (name: string) => recipes.find((r) => r.name === name);
export const byKind = kinds.map(([id, label]) => ({ id, label, of: recipes.filter((r) => r.category === id) })).filter((k) => k.of.length);

/** The images a recipe runs. */
export const images = (r: Recipe) => [...(r.block.container ?? "").matchAll(/^\s+image\s*= "([^"]+)"/gm)].map((m) => m[1]);

/** The first container's block with a port that a system keeps from its users: without names it needs a `host_port`. */
export const low = (r: Recipe) => [...(r.block.container ?? "").matchAll(/^container "([^"]+)" \{\n([\s\S]*?)^\}/gm)].find(([, , body]) => Number(body.match(/^  port\s*= (\d+)/m)?.[1] ?? 1024) < 1024 && !/^  host_port\s*=/m.test(body))?.[1];

/** The lines an app's block takes to be connected. */
export function app(w: Way): string {
  const env = Object.entries(w.connect ?? {});
  const wide = Math.max(...env.map(([k]) => k.length));
  return `app "api" {\n  run  = "npm run dev"\n  port = 3000\n\n  env = {\n${env.map(([k, v]) => `    ${k.padEnd(wide)} = ${v}`).join("\n")}\n  }\n}`;
}

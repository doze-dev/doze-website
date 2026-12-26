// What the documentation's search looks through: every page, section by section, as plain words.
import { getCollection } from "astro:content";
import { at, menu } from "../../docs/menu";
const slug = (s: string) => s.toLowerCase().replace(/`/g, "").replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-");
const plain = (s: string) => s.replace(/```\w*\n?/g, " ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[`*|>#]/g, " ").replace(/-{3,}/g, " ").replace(/\s+/g, " ").trim();
export async function GET() {
  const order = menu.flatMap((g) => g.pages.map((p) => p.id));
  const all = (await getCollection("docs")).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const out = all.flatMap((e) => {
    // A `##` inside a code block is a comment, not a section.
    const parts: { h: string; text: string[] }[] = [{ h: "", text: [e.data.lead] }];
    let code = false;
    for (const line of (e.body ?? "").split("\n")) {
      if (line.startsWith("```")) code = !code;
      const h = !code && line.match(/^#{2,3} (.+)/);
      if (h) parts.push({ h: h[1], text: [] });
      else parts.at(-1)!.text.push(line);
    }
    return parts.map((p) => ({ p: e.data.title, h: plain(p.h), u: at(e.id) + (p.h ? `#${slug(p.h)}` : ""), t: plain(p.text.join("\n")) }));
  });
  return new Response(JSON.stringify(out), { headers: { "content-type": "application/json" } });
}

// Every internal link in the built site must land on a page: reads each dist/**/*.html, collects href="/..." and
// checks the target file exists. What looks like an e-mail address (postgres://app:app@…) must stand between the two
// comments that keep Cloudflare from hiding it (src/layouts/Page.astro). Exits 1 listing what is wrong.
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Glob } from "bun";

const dist = resolve(import.meta.dir, "../dist");
const broken = new Map<string, Set<string>>();
let checked = 0;
const open: string[] = [];
for (const file of new Glob("**/*.html").scanSync(dist)) {
  const html = readFileSync(join(dist, file), "utf8");
  if (/[\w.:-]+@[\w-]+\.\w/.test(html.replace(/<!--email_off-->[\s\S]*?<!--\/email_off-->/g, "").replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ""))) open.push(`/${file}`);
  for (const m of html.matchAll(/(?:href|src|poster)="(\/[^"#?]*)/g)) {
    const href = m[1];
    if (href.startsWith("//")) continue;
    checked++;
    const target = href.endsWith("/") ? join(dist, href, "index.html") : join(dist, href);
    if (!existsSync(target)) {
      if (!broken.has(href)) broken.set(href, new Set());
      broken.get(href)?.add(`/${file.replace(/index\.html$/, "")}`);
    }
  }
}
if (open.length) {
  console.log(`an address that Cloudflare would hide, outside email_off: ${open.join(", ")}`);
  process.exit(1);
}
if (broken.size) {
  for (const [href, from] of broken) console.log(`broken ${href}  (from ${[...from].slice(0, 3).join(", ")}${from.size > 3 ? ", …" : ""})`);
  process.exit(1);
}
console.log(`links: ${checked} internal links, all land on a page`);

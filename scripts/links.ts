// Every internal link in the built site must land on a page: reads each dist/**/*.html, collects href="/..." and
// checks the target file exists. Exits 1 listing the broken ones.
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Glob } from "bun";

const dist = resolve(import.meta.dir, "../dist");
const broken = new Map<string, Set<string>>();
let checked = 0;
for (const file of new Glob("**/*.html").scanSync(dist)) {
  const html = readFileSync(join(dist, file), "utf8");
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
if (broken.size) {
  for (const [href, from] of broken) console.log(`broken ${href}  (from ${[...from].slice(0, 3).join(", ")}${from.size > 3 ? ", …" : ""})`);
  process.exit(1);
}
console.log(`links: ${checked} internal links, all land on a page`);

// bun scripts/docs-look.ts [FOLDER], after a build: every docs page at three widths, for sideways scroll, errors, long code lines
// and lists without numbers. With a folder, a picture of each page goes there.
import { chromium } from "playwright";
import { Glob } from "bun"; import { mkdirSync } from "fs";
const root = import.meta.dir + "/../dist"; const out = process.argv[2]; if (out) mkdirSync(out, { recursive: true });
const srv = Bun.serve({ port: 0, hostname: "127.0.0.1", async fetch(r) { let p = decodeURIComponent(new URL(r.url).pathname); if (p.endsWith("/")) p += "index.html"; const f = Bun.file(root + p); return (await f.exists()) ? new Response(f) : new Response("no", { status: 404 }); } });
const pages = [...new Glob("docs/**/index.html").scanSync({ cwd: root })].map((p) => "/" + p.replace("index.html", "")).sort();
const b = await chromium.launch(); let bad = 0; const q = [...pages];
await Promise.all([0, 1, 2, 3].map(async () => {
  const pg = await b.newPage(); const errs: string[] = []; pg.on("pageerror", (e) => errs.push(e.message)); pg.on("response", (r) => r.status() >= 400 && errs.push(r.status() + " " + r.url()));
  for (let p; (p = q.shift()); ) {
    for (const w of [390, 820, 1440]) {
      await pg.setViewportSize({ width: w, height: 900 }); errs.length = 0;
      await pg.goto(`http://127.0.0.1:${srv.port}${p}`, { waitUntil: "load" });
      const m = await pg.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, h: document.documentElement.scrollHeight, wide: [...document.querySelectorAll("main pre")].filter((e) => e.scrollWidth > e.clientWidth + 1).length, ol: [...document.querySelectorAll("main ol")].filter((e) => !e.closest("nav,aside") && getComputedStyle(e).listStyleType === "none").length }));
      if (m.over > 0 || errs.length || (w === 1440 && (m.wide || m.ol))) { bad++; console.log(p, w, JSON.stringify(m), errs.slice(0, 2).join(" | ")); }
      if (out && w === 1440) await pg.screenshot({ path: `${out}/${p.replaceAll("/", "_")}.png`, fullPage: true });
    }
  }
}));
console.log(`${pages.length} pages, ${bad} to look at`); await b.close(); srv.stop(true);

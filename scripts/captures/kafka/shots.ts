// The broker console's captures, dark, 1440x900 at 2x, over the shop of shop.ts (let it run a minute first).
//   bun shots.ts <console url> <out folder> [name …]      from a folder where `playwright` resolves; Chrome installed
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium } = createRequire(`${process.cwd()}/`)("playwright") as typeof import("playwright");

const [base, out, ...only] = process.argv.slice(2);
if (!base || !out) throw new Error("usage: bun shots.ts <console url> <out folder> [name …]");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: "dark", reducedMotion: "reduce" });
page.setDefaultTimeout(10_000);
const go = async (path: string, settle = 2500) => { await page.goto(base + path); await page.waitForTimeout(settle); };

const shots: Record<string, () => Promise<void>> = {
  home: () => go("/"),
  topics: () => go("/topics"),
  messages: () => go("/topics/orders.placed"),
  record: async () => { // an order of one line, near the top: its whole JSON fits, and the page stays unscrolled
    for (let tries = 0; tries < 30; tries++) {
      await go("/topics/orders.placed");
      const rows = page.locator("table").first().locator("tbody tr");
      const sizes = await rows.evaluateAll((rs) => rs.slice(0, 6).map((r) => Number(/(\d+) B/.exec((r as HTMLElement).innerText)?.[1])));
      const at = sizes.findIndex((n) => n < 245);
      if (at < 0) continue;
      await rows.nth(at).locator("a,button").first().click();
      return void (await page.waitForTimeout(1500));
    }
    throw new Error("no order of one line came");
  },
  groups: () => go("/groups"),
  group: () => go("/groups/analytics/lag"),
  live: async () => { await go("/live"); await page.getByText("Live tail", { exact: true }).last().click(); await page.waitForTimeout(9000); },
  tail: () => go("/tail?topic=orders.placed&topic=payments.settled&topic=deliveries.updated&topic=stock.changed", 24_000),
  schemas: () => go("/schemas"),
  schema: () => go("/schemas/subjects/orders.placed-value"),
  lab: async () => {
    await go("/lab");
    await page.getByText("Got it, fold this away").click();
    for (const recipe of ["slow-fetch", "fail-leader"]) {
      await go(`/lab?new=${recipe.split("-")[0]}&recipe=${recipe}`);
      await page.getByRole("button", { name: "Start rehearsal" }).click();
      await page.waitForTimeout(2000);
    }
    await page.waitForTimeout(18_000);
    await go("/lab");
  },
};
for (const [name, set] of Object.entries(shots)) {
  if (only.length && !only.includes(name)) continue;
  await set();
  await page.mouse.move(1439, 899);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${out}/kafka-${name}.png` });
  console.log(name, page.url());
}
await browser.close();

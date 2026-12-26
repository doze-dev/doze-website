// kafka-tail.mp4: the console's Live tail following four topics while the shop of shop.ts writes; real speed, no pointer.
//   bun tail-film.ts <console url> <out folder> [seconds]     from a folder where `playwright` resolves; Chrome, ffmpeg
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
const { chromium } = createRequire(`${process.cwd()}/`)("playwright") as typeof import("playwright");

const [base, out, seconds = "13"] = process.argv.slice(2);
if (!base || !out) throw new Error("usage: bun tail-film.ts <console url> <out folder> [seconds]");
const length = Number(seconds), dir = mkdtempSync(`${tmpdir()}/tail-`);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: "dark" });
await page.goto(`${base}/tail?${["orders.placed", "payments.settled", "stock.changed", "deliveries.updated"].map((t) => `topic=${t}`).join("&")}`);
await page.getByText("Relaxed · 3 s").click();
await page.getByText("Realtime · 1 s").click();
await page.waitForTimeout(1000);
await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
await page.mouse.move(1439, 899);
await page.waitForTimeout(15_000); // the table fills
// Start just after some records came in and their rows have settled.
const top = () => page.locator("table tbody tr").first().innerText();
for (const was = await top(); (await top()) === was; ) await page.waitForTimeout(50);
await page.waitForTimeout(600);

const cdp = await page.context().newCDPSession(page);
const frames: { t: number; file: string }[] = [];
cdp.on("Page.screencastFrame", (f) => {
  const file = `${dir}/${String(frames.length).padStart(5, "0")}.jpg`;
  writeFileSync(file, Buffer.from(f.data, "base64"));
  frames.push({ t: f.metadata.timestamp!, file });
  cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: 2880, maxHeight: 1800, everyNthFrame: 1 });
await page.waitForTimeout((length + 1) * 1000);
await cdp.send("Page.stopScreencast");
await browser.close();

// Each frame as long as it was on screen, then 30 a second.
const list = frames.map((f, i) => `file '${f.file}'\nduration ${((frames[i + 1]?.t ?? f.t + 0.5) - f.t).toFixed(4)}`).join("\n");
writeFileSync(`${dir}/list.txt`, `${list}\nfile '${frames.at(-1)!.file}'\n`);
await Bun.$`ffmpeg -v error -y -f concat -safe 0 -i ${dir}/list.txt -t ${length} -an -vf scale=1920:-2:flags=lanczos:in_range=full:out_range=tv:out_color_matrix=bt709,fps=30,format=yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:v libx264 -crf 21 -preset slow -pix_fmt yuv420p -movflags +faststart ${out}/kafka-tail.mp4`;
await Bun.$`ffmpeg -v error -y -i ${out}/kafka-tail.mp4 -frames:v 1 ${out}/kafka-tail-poster.png`;
rmSync(dir, { recursive: true });
console.log(`${frames.length} frames in ${length} s`);

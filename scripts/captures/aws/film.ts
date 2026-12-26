// A short film of Live's map while the shop works, at real speed: the page draws a dot for each call as it arrives.
//   bun scripts/captures/aws/film.ts <endpoint> <console> <out folder>
// aws-live-map.mp4 is the map alone; aws-live-map-and-calls.mp4 is a taller window with the list of calls filling under it.
// Needs Google Chrome and ffmpeg. The end is faded into the beginning, so it loops. Each has its first frame as a poster.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { scrollTo } from "./shot";
import { courier, every, office, orders, packing, payments, placeOrder, web } from "./work";

const [, consoleUrl, out] = process.argv.slice(2);
if (!consoleUrl || !out) throw new Error("usage: bun film.ts <endpoint> <console> <out folder>");
const SECONDS = 12;
/** How long the shop works before the film: the map puts the busiest first, and it has to have made up its mind. */
const WARM_UP = 330;
const FADE = 0.6;
const films = [
  { name: "aws-live-map", view: "map", height: 900 },
  { name: "aws-live-map-and-calls", view: "both", height: 1500 },
];

const browser = await chromium.launch({ channel: "chrome" });
try {
  // The same work as traffic.ts, closer together.
  const end = Date.now() + 1000 * (WARM_UP + films.length * (SECONDS + 25));
  const traffic = [every("web-shop", 1_300, web, end), every("orders-api", 1_000, (n) => orders(n % 12 === 0 ? 1 : n), end), every("new orders", 4_000, (n) => placeOrder(100 + n), end), every("packing-app", 2_200, packing, end), every("courier-app", 1_900, courier, end), every("payments", 1_700, payments, end), every("back-office", 2_900, office, end)];
  await Bun.sleep(WARM_UP * 1000);
  for (const f of films) await record(f);
  await Promise.all(traffic);
} finally {
  await browser.close();
}

async function record({ name, view, height }: (typeof films)[number]): Promise<void> {
  const frames = await mkdtemp(join(tmpdir(), "aws-film-"));
  const context = await browser.newContext({ viewport: { width: 1440, height }, deviceScaleFactor: 2, colorScheme: "dark", locale: "en-GB", timezoneId: "Europe/London" });
  await context.addInitScript(() => { if (self === top) localStorage.setItem("doze-aws.theme", "dark"); });
  const page = await context.newPage();
  await page.goto(`${consoleUrl}/live?view=${view}&layout=domain`);
  await page.waitForTimeout(2_500);
  await page.getByText(/^Not wired/).first().click(); // folds the list of what nothing calls
  await scrollTo(page, "Apps", 72);
  await page.mouse.move(1438, 60); // off the cards, so none is lit
  await page.waitForTimeout(2_500);

  const cdp = await context.newCDPSession(page);
  const taken: { at: number; file: string }[] = [];
  const writes: Promise<void>[] = [];
  cdp.on("Page.screencastFrame", (f) => {
    const file = `${String(taken.length).padStart(5, "0")}.jpg`;
    taken.push({ at: f.metadata.timestamp ?? Date.now() / 1000, file });
    writes.push(writeFile(join(frames, file), Buffer.from(f.data, "base64")));
    void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => undefined);
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95, maxWidth: 2880, maxHeight: height * 2, everyNthFrame: 1 });
  await page.waitForTimeout((SECONDS + FADE) * 1000 + 700);
  await cdp.send("Page.stopScreencast");
  await Promise.all(writes);
  await context.close();
  console.log(`${name}: ${taken.length} frames in ${(taken.at(-1)!.at - taken[0]!.at).toFixed(1)} s`);

  await writeFile(join(frames, "list.txt"), taken.map((f, i) => `file '${f.file}'\nduration ${((taken[i + 1]?.at ?? f.at + 1 / 30) - f.at).toFixed(4)}`).join("\n"));
  const film = join(out, `${name}.mp4`);
  const run = (args: string[]) => {
    const r = Bun.spawnSync(["ffmpeg", "-y", "-v", "error", ...args]);
    if (r.exitCode !== 0) throw new Error(r.stderr.toString());
  };
  // [tail] is what comes after the film's length: faded over its first moments, so the last frame runs on into the first.
  run(["-f", "concat", "-i", join(frames, "list.txt"), "-filter_complex", `fps=30,scale=1920:-2:flags=lanczos:out_range=tv,format=yuv420p,split[a][b];[a]trim=0:${SECONDS},setpts=PTS-STARTPTS[main];[b]trim=${SECONDS}:${SECONDS + FADE},setpts=PTS-STARTPTS,format=yuva420p,fade=t=out:st=0:d=${FADE}:alpha=1[tail];[main][tail]overlay=eof_action=pass,format=yuv420p`, "-an", "-color_range", "tv", "-c:v", "libx264", "-preset", "veryslow", "-crf", "23", "-movflags", "+faststart", film]);
  run(["-i", film, "-frames:v", "1", join(out, `${name}-poster.png`)]);
  await rm(frames, { recursive: true, force: true });
}

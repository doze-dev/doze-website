// Takes the captures: the console's pages in the dark theme at 1440 x 900, twice the pixels, with nothing hovered.
//   bun scripts/captures/aws/shoot.ts <endpoint> <console> <out folder> [file,file]
// Needs Google Chrome. Prints each file with what went wrong on its page (a failed request, an error in the console).
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { Aws } from "./client";
import * as apigateway from "./services/apigateway";
import * as cloudformation from "./services/cloudformation";
import * as cloudwatch from "./services/cloudwatch";
import * as dynamodb from "./services/dynamodb";
import * as ecr from "./services/ecr";
import * as ecs from "./services/ecs";
import * as eventbridge from "./services/eventbridge";
import * as iam from "./services/iam";
import * as kinesis from "./services/kinesis";
import * as kms from "./services/kms";
import * as lambda from "./services/lambda";
import * as logs from "./services/logs";
import * as s3 from "./services/s3";
import * as scheduler from "./services/scheduler";
import * as secretsmanager from "./services/secretsmanager";
import * as ses from "./services/ses";
import * as sns from "./services/sns";
import * as sqs from "./services/sqs";
import * as ssm from "./services/ssm";
import * as stepfunctions from "./services/stepfunctions";
import * as spaces from "./spaces";

const [endpoint, consoleUrl, out, only] = process.argv.slice(2);
if (!endpoint || !consoleUrl || !out) throw new Error("usage: bun shoot.ts <endpoint> <console> <out folder> [file,file]");
const aws = new Aws(endpoint, ((await (await fetch(`${consoleUrl}/api/v1/about`, { headers: { "X-Console": "1" } })).json()) as { account: string }).account);
const all = [spaces, apigateway, cloudformation, cloudwatch, dynamodb, ecr, ecs, eventbridge, iam, kinesis, kms, lambda, logs, s3, scheduler, secretsmanager, ses, sns, sqs, ssm, stepfunctions].flatMap((m) => m.shots).concat(spaces.last);
const wanted = only ? all.filter((s) => only.split(",").includes(s.file)) : all;

/** Waits until the page has stopped drawing: no skeleton left, its height and its requests unchanged for 700 ms. */
async function settled(page: Page): Promise<void> {
  await page.locator("h1").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => document.querySelectorAll('[data-slot="skeleton"], [aria-busy="true"]').length === 0, undefined, { timeout: 8_000 }).catch(() => undefined);
  await page.evaluate(async () => {
    const state = () => `${document.documentElement.scrollHeight}:${document.body.innerText.length}`;
    let last = state();
    for (let quiet = 0, tries = 0; quiet < 700 && tries < 60; tries++) {
      await new Promise((r) => setTimeout(r, 100));
      const now = state();
      quiet = now === last ? quiet + 100 : 0;
      last = now;
    }
  });
}

await mkdir(out, { recursive: true });
// A sandboxed frame (a mail) in a process of its own is drawn at half its width when the pixels are doubled: keep it in the page's.
const browser = await chromium.launch({ channel: "chrome", args: ["--disable-features=IsolateSandboxedIframes"] });
try {
  for (const shot of wanted) {
    const context = await browser.newContext({ viewport: { width: 1440, height: shot.height ?? 900 }, deviceScaleFactor: 2, colorScheme: "dark", reducedMotion: "reduce", locale: "en-GB", timezoneId: "Europe/London" });
    await context.addInitScript(() => { if (self === top) localStorage.setItem("doze-aws.theme", "dark"); }) // not in the sandboxed frame of a mail;
    const page = await context.newPage();
    const wrong: string[] = [];
    page.on("response", (r) => { if (r.status() >= 400) wrong.push(`${r.status()} ${r.request().method()} ${new URL(r.url()).pathname}`); });
    page.on("console", (m) => { if (m.type() === "error") wrong.push(m.text().slice(0, 160)); });
    page.on("pageerror", (e) => wrong.push(e.message));
    const path = typeof shot.path === "string" ? shot.path : await shot.path(aws);
    try {
      await page.goto(`${consoleUrl}${path}`);
      await settled(page);
      if (shot.before) {
        await shot.before(page, aws);
        await settled(page);
      }
      await page.mouse.move(1439, 1);
      await page.waitForTimeout(250);
      await page.screenshot({ path: join(out, `${shot.file}.png`) });
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      console.log(`${shot.file}: ${path} (page ${height} px)${wrong.length ? `\n  ${wrong.join("\n  ")}` : ""}`);
    } catch (e) {
      console.log(`${shot.file}: FAILED ${path}: ${(e as Error).message.split("\n")[0]}`);
    }
    await context.close();
  }
} finally {
  await browser.close();
}

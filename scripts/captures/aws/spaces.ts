// The console's own spaces: Home, Live's map and calls, the Lab, and the list of everything the shop has.
import type { Page } from "playwright";
import { type Shot, scrollTo } from "./shot";

const headers = { "X-Console": "1", "Content-Type": "application/json" };
/** Three rules on the Lab, as a person rehearsing a bad evening would make them; they end by themselves in a quarter of an hour. */
async function rehearse(page: Page): Promise<void> {
  const rule = (name: string, services: string[], operations: string[], resources: string[], effect: object, share: object) => page.evaluate(([headers, data]) => fetch("/api/v1/lab/rules", { method: "POST", headers: headers as HeadersInit, body: JSON.stringify(data) }).then((r) => { if (!r.ok) throw new Error(`rule: ${r.status}`); }), [headers, { name, matcher: { services, operations, regions: [], callers: [], resources }, effect, share, ends_in_secs: 900 }] as const);
  await rule("The baskets table is throttled", ["dynamodb"], ["PutItem"], ["baskets"], { kind: "fail", error: "throttle" }, { kind: "nth", n: 3 });
  await rule("Photos load slowly", ["s3"], ["GetObject"], ["market-product-photos*"], { kind: "slow", delay_ms: 600, jitter_ms: 200 }, { kind: "every" });
  await rule("The clickstream is down now and then", ["kinesis"], ["PutRecords"], ["clickstream"], { kind: "fail", error: "unavailable" }, { kind: "percent", percent: 30 });
  await page.waitForTimeout(75_000); // the shop goes on calling, and each rule counts what it touched
  await page.reload();
  await page.getByText("Photos load slowly").first().waitFor();
}


export const shots: Shot[] = [
  { file: "aws-home", path: "/" },
  { file: "aws-live-map", path: "/live?view=map&layout=domain", before: (page) => scrollTo(page, "Apps", 72) },
  { file: "aws-live-calls", path: "/live?view=wire" },
  { file: "aws-resources", path: "/resources" },
];

/** Taken last: its rules bend the calls the other pages would show. */
export const last: Shot[] = [{ file: "aws-lab", path: "/lab", before: rehearse }];

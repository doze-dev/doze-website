// Lambda: the shop's functions beside the one its CloudFormation stack makes (receipt-pdf), their triggers, versions and runs.
import { type Aws, until } from "../client";
import type { Shot } from "../shot";
import { order } from "../shop";
import { zip } from "../zip";
import { RECEIPT_PDF, RESIZE_PHOTO, small, STOREFRONT, TAKE_PAYMENT } from "./lambda-code";

const PY = { Runtime: "python3.13", Handler: "index.handler" };
const NODE = { Runtime: "nodejs22.x", Handler: "index.handler" };

type Fn = { name: string; about: string; runtime: typeof PY; code: string; memory?: number; timeout?: number; env?: Record<string, string> };
const FUNCTIONS: Fn[] = [
  { name: "resize-photo", about: "Makes three sizes of every product photo", runtime: NODE, code: RESIZE_PHOTO, memory: 1024, timeout: 60, env: { QUALITY: "82", FORMAT: "webp" } },
  { name: "take-payment", about: "Charges the card kept for an order", runtime: PY, code: TAKE_PAYMENT, memory: 256, timeout: 15 },
  { name: "storefront-api", about: "Answers the shop's public API", runtime: NODE, code: STOREFRONT, memory: 512, timeout: 10 },
  { name: "send-order-email", about: "Writes to the customer when an order moves on", runtime: PY, code: small("Writes to the customer when an order moves on.", '"%d messages to send", len(event.get("Records", []))', '{"sent": len(event.get("Records", []))}'), memory: 256, timeout: 30 },
  { name: "stock-alert", about: "Tells the buyers when a product runs low", runtime: PY, code: small("Tells the buyers when a product runs low.", '"%d stock changes read", len(event.get("Records", []))', '{"alerts": 0}') },
  { name: "nightly-sales-export", about: "Writes the day's sales to market-exports", runtime: PY, code: small("Writes the day's sales to market-exports.", '"sales written for %s", event.get("day", "today")', '{"rows": 412, "file": "sales/daily.csv"}'), memory: 512, timeout: 300 },
  { name: "delivery-eta", about: "Works out when the van arrives", runtime: NODE, code: `export const handler = async (event) => {\n  const minutes = 6 + 4 * (event.stops ?? 3);\n  console.log(\`\${event.orderId ?? "route"}: \${minutes} minutes away\`);\n  return { minutes };\n};\n` },
];

const invoke = (aws: Aws, name: string, event: unknown) => aws.rest("lambda", "POST", `/2015-03-31/functions/${name}/invocations`, event);
const receiptEvent = (n: number) => {
  const o = order(n);
  return { orderId: o.id, customer: o.customer.name, placedAt: o.placed, lines: o.lines, total: o.total };
};

export async function seed(aws: Aws): Promise<void> {
  const Role = aws.arn("iam", "role/market-functions");
  for (const f of FUNCTIONS) {
    await aws.rest("lambda", "POST", "/2015-03-31/functions", { FunctionName: f.name, Description: f.about, ...f.runtime, Role, Code: { ZipFile: zip({ [f.runtime === NODE ? "index.mjs" : "index.py"]: f.code }) }, MemorySize: f.memory ?? 128, Timeout: f.timeout ?? 10, Environment: { Variables: f.env ?? {} }, Tags: { app: "market" } });
  }
  await aws.rest("lambda", "POST", "/2018-10-31/layers/market-common/versions", { Description: "Prices, dates and logging the functions share", Content: { ZipFile: zip({ "python/market_common.py": "CURRENCY = 'GBP'\n" }) }, CompatibleRuntimes: ["python3.13"] });

  // receipt-pdf: two versions and the alias the topic's subscription would move to.
  const fn = "/2015-03-31/functions/receipt-pdf";
  await aws.rest("lambda", "POST", `${fn}/versions`, { Description: "First receipts" });
  await aws.rest("lambda", "PUT", `${fn}/code`, { ZipFile: zip({ "index.py": RECEIPT_PDF.replace("time.sleep(0.04)", "time.sleep(0.03)") }) });
  await aws.rest("lambda", "POST", `${fn}/versions`, { Description: "Prices line up on the right" });
  await aws.rest("lambda", "POST", `${fn}/aliases`, { Name: "live", FunctionVersion: "2", Description: "What customers get" });

  // The queues, the stream and the bucket that start functions.
  await aws.rest("lambda", "POST", "/2015-03-31/event-source-mappings", { FunctionName: "send-order-email", EventSourceArn: aws.arn("sqs", "emails"), BatchSize: 5 });
  const stream = (await aws.json("dynamodb", "DescribeTable", { TableName: "orders" })).Table.LatestStreamArn;
  await aws.rest("lambda", "POST", "/2015-03-31/event-source-mappings", { FunctionName: "stock-alert", EventSourceArn: stream, StartingPosition: "LATEST", BatchSize: 20 });
  await aws.rest("lambda", "POST", "/2015-03-31/functions/resize-photo/policy", { StatementId: "photos-bucket", Action: "lambda:InvokeFunction", Principal: "s3.amazonaws.com", SourceArn: "arn:aws:s3:::market-product-photos" });
  await until("receipt-pdf being ready", async () => (await aws.rest("lambda", "GET", `${fn}/configuration`)).LastUpdateStatus !== "InProgress");
}

/** Runs, over time: receipts for the newest orders, now and then a photo or an arrival time. */
export async function run(aws: Aws, n: number): Promise<void> {
  await invoke(aws, "receipt-pdf", receiptEvent(n % 12));
  if (n % 3 === 0) await invoke(aws, "delivery-eta", { orderId: order(8 + (n % 4)).id, stops: 2 + (n % 5) });
}

export const shots: Shot[] = [
  { file: "aws-lambda", path: "/resources/lambda/functions/receipt-pdf" },
  { file: "aws-lambda-2", path: "/resources/lambda/functions/receipt-pdf?tab=monitor" },
];

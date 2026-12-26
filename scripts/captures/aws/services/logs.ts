// CloudWatch Logs: what the shop's services wrote over the day, beside the groups the functions make for themselves.
import type { Aws } from "../client";
import type { Shot } from "../shot";
import { order, PRODUCTS } from "../shop";

const ACCESS = ["GET / 200", "GET /p/{sku} 200", "GET /search?q=oat+drink 200", "POST /basket 201", "GET /basket 200", "POST /checkout 303", "GET /p/{sku} 200", "GET /p/plum-jam 404"];

/** The `n`th line of a service's log. */
function line(group: string, n: number): string {
  const o = order(n % 40);
  if (group === "/market/web") return `${ACCESS[n % ACCESS.length]!.replace("{sku}", PRODUCTS[(n * 7) % PRODUCTS.length]!.sku)} ${12 + ((n * 31) % 90)} ms session=s-${(((n * 37) % 23) + 4096).toString(16)}`;
  if (group === "/market/orders") {
    const kinds = [{ level: "info", msg: "order paid", orderId: o.id, total: o.total / 100, lines: o.lines.length }, { level: "info", msg: "slot held", orderId: o.id, slot: o.slot }, { level: "info", msg: "fulfilment started", orderId: o.id }, { level: "warn", msg: "stock low", sku: PRODUCTS[n % PRODUCTS.length]!.sku, onShelf: 9 + (n % 20) }, { level: "info", msg: "receipt stored", orderId: o.id, kB: 38 + (n % 20) }];
    if (n % 41 === 17) return JSON.stringify({ level: "error", msg: "card declined", orderId: o.id, tries: 1 });
    return JSON.stringify(kinds[n % kinds.length]);
  }
  if (group === "/market/packing") return JSON.stringify({ level: "info", msg: n % 3 ? "bag packed" : "job taken", orderId: o.id, bench: 1 + (n % 4) });
  return JSON.stringify({ level: "info", msg: n % 2 ? "stop reached" : "van left", van: `van-${1 + (n % 3)}`, stop: 1 + (n % 14) });
}

const GROUPS: [name: string, days: number, streams: string[], every: number][] = [
  ["/market/orders", 30, ["orders-7c9f/2", "orders-7c9f/1"], 41_000],
  ["/market/web", 14, ["web-5d2b/3", "web-5d2b/2", "web-5d2b/1"], 23_000],
  ["/market/packing", 14, ["packing-1"], 97_000],
  ["/market/couriers", 7, ["couriers-1"], 131_000],
];

const write = (aws: Aws, logGroupName: string, logStreamName: string, events: { timestamp: number; message: string }[]) => aws.json("logs", "PutLogEvents", { logGroupName, logStreamName, logEvents: events });

export async function seed(aws: Aws): Promise<void> {
  const now = Date.now();
  for (const [name, days, streams, every] of GROUPS) {
    await aws.json("logs", "CreateLogGroup", { logGroupName: name, tags: { app: "market" } });
    await aws.json("logs", "PutRetentionPolicy", { logGroupName: name, retentionInDays: days });
    for (const [i, stream] of streams.entries()) {
      await aws.json("logs", "CreateLogStream", { logGroupName: name, logStreamName: stream });
      const count = 700;
      const events = Array.from({ length: count }, (_, k) => {
        const n = count - k;
        const timestamp = now - n * every - ((n * 7919) % (every / 2)) - i * 4_000;
        return { timestamp, message: line(name, n + i * 3) };
      }).sort((a, b) => a.timestamp - b.timestamp);
      for (let from = 0; from < count; from += 350) await write(aws, name, stream, events.slice(from, from + 350)); // a call may span a day
    }
  }
  await aws.json("logs", "PutMetricFilter", { logGroupName: "/market/orders", filterName: "cards-declined", filterPattern: '{ $.msg = "card declined" }', metricTransformations: [{ metricNamespace: "Market/Logs", metricName: "CardsDeclined", metricValue: "1", unit: "Count" }] });
  await aws.json("logs", "PutMetricFilter", { logGroupName: "/market/orders", filterName: "orders-paid", filterPattern: '{ $.msg = "order paid" }', metricTransformations: [{ metricNamespace: "Market/Logs", metricName: "OrdersPaid", metricValue: "1", unit: "Count" }] });
}

/** The next lines of one service's group, as time goes on. */
export async function run(aws: Aws, group: string, n: number): Promise<void> {
  const [name, , streams] = GROUPS.find(([g]) => g === group)!;
  const at = Date.now();
  await write(aws, name, streams[0]!, [{ timestamp: at - 900, message: line(name, n + 1) }, { timestamp: at, message: line(name, n + 2) }]);
}

export const shots: Shot[] = [{ file: "aws-cloudwatch-logs", path: `/resources/logs/streams/${encodeURIComponent("orders-7c9f/2")}?group=${encodeURIComponent("/market/orders")}` }];

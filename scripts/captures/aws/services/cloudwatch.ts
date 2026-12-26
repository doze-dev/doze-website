// CloudWatch: a day of the shop's own metrics, the alarms on them, and a dashboard that shows both.
import type { Aws } from "../client";
import type { Shot } from "../shot";
import { trade } from "../shop";

const FIVE = 300_000;
type Series = { metric: string; unit: string; dims: [string, string][]; value: (at: number) => number };
const D: [string, string][] = [["Shop", "market"]];
const SERIES: Series[] = [
  { metric: "OrdersPaid", unit: "Count", dims: D, value: (t) => Math.round(trade(t, 26)) },
  { metric: "BasketsStarted", unit: "Count", dims: D, value: (t) => Math.round(trade(t - 900_000, 61, 2)) },
  { metric: "CardsDeclined", unit: "Count", dims: D, value: (t) => Math.round(trade(t, 1.9, 3)) },
  { metric: "PageTime", unit: "Milliseconds", dims: [["Page", "product"]], value: (t) => 84 + trade(t, 70, 4) },
  { metric: "PageTime", unit: "Milliseconds", dims: [["Page", "checkout"]], value: (t) => 131 + trade(t, 120, 5) },
  { metric: "PackingWaiting", unit: "Count", dims: [["Queue", "packing"]], value: (t) => Math.round(trade(t - 2_400_000, 19, 6)) },
  { metric: "DeadLetters", unit: "Count", dims: [["Queue", "packing-dlq"]], value: (t) => (Date.now() - t < 2_700_000 ? 1 : 0) },
  { metric: "VansOut", unit: "Count", dims: D, value: (t) => Math.min(6, Math.round(trade(t - 5_400_000, 7, 7))) },
  { metric: "FridgeTemperature", unit: "None", dims: [["Fridge", "bench-1"]], value: (t) => 3.6 + Math.sin(t / 2_100_000) * 0.5 },
];

const point = (s: Series, at: number) => ({ MetricName: s.metric, Unit: s.unit, Timestamp: at / 1000, Value: Math.round(s.value(at) * 10) / 10, Dimensions: s.dims.map(([Name, Value]) => ({ Name, Value })) });
const put = (aws: Aws, MetricData: object[]) => aws.json("cloudwatch", "PutMetricData", { Namespace: "Market", MetricData });

let last = Math.floor(Date.now() / FIVE) * FIVE;
/** The points of each five minutes that have passed since this program started, once. */
export async function now(aws: Aws): Promise<void> {
  const at = Math.floor(Date.now() / FIVE) * FIVE;
  if (at <= last) return;
  last = at;
  await put(aws, SERIES.map((s) => point(s, at)));
}

const dashboard = (aws: Aws) => {
  const metric = (title: string, x: number, y: number, width: number, metrics: unknown[], more: object = {}) => ({ type: "metric", x, y, width, height: 5, properties: { title, view: "timeSeries", period: 300, region: aws.region, stat: "Sum", metrics, ...more } });
  return JSON.stringify({
    start: "-PT12H",
    widgets: [
      metric("Orders and baskets", 0, 0, 12, [["Market", "BasketsStarted", "Shop", "market", { label: "Baskets" }], ["Market", "OrdersPaid", "Shop", "market", { label: "Orders" }]]),
      metric("Page time, ms", 12, 0, 12, [["Market", "PageTime", "Page", "checkout", { label: "Checkout" }], ["Market", "PageTime", "Page", "product", { label: "Product" }]], { stat: "Average" }),
      metric("Vans out", 0, 5, 6, [["Market", "VansOut", "Shop", "market"]], { view: "singleValue", stat: "Maximum" }),
      metric("Waiting at the bench", 6, 5, 9, [["Market", "PackingWaiting", "Queue", "packing", { label: "Bags" }]], { stat: "Maximum" }),
      { type: "alarm", x: 15, y: 5, width: 9, height: 5, properties: { title: "Alarms", alarms: ALARMS.map((a) => aws.arn("cloudwatch", `alarm:${a.name}`)) } },
    ],
  });
};

type Alarm = { name: string; about: string; metric: string; dims: [string, string][]; stat: string; op: string; threshold: number; state: "OK" | "ALARM"; why: string };
const ALARMS: Alarm[] = [
  { name: "packing-dead-letters", about: "A packing job failed five times and was set aside.", metric: "DeadLetters", dims: [["Queue", "packing-dlq"]], stat: "Maximum", op: "GreaterThanOrEqualToThreshold", threshold: 1, state: "ALARM", why: "Threshold Crossed: 1 datapoint [1.0] was greater than or equal to the threshold (1.0)." },
  { name: "checkout-slow", about: "The checkout takes over 400 ms", metric: "PageTime", dims: [["Page", "checkout"]], stat: "Average", op: "GreaterThanThreshold", threshold: 400, state: "OK", why: "Threshold Crossed: 1 datapoint was not greater than the threshold (400.0)." },
  { name: "cards-declined", about: "More than 8 cards declined in five minutes", metric: "CardsDeclined", dims: D, stat: "Sum", op: "GreaterThanThreshold", threshold: 8, state: "OK", why: "Threshold Crossed: 1 datapoint was not greater than the threshold (8.0)." },
  { name: "bench-falling-behind", about: "Over 30 bags wait at the bench", metric: "PackingWaiting", dims: [["Queue", "packing"]], stat: "Maximum", op: "GreaterThanThreshold", threshold: 30, state: "OK", why: "Threshold Crossed: 1 datapoint was not greater than the threshold (30.0)." },
  { name: "fridge-too-warm", about: "Bench 1's fridge is above 5 degrees", metric: "FridgeTemperature", dims: [["Fridge", "bench-1"]], stat: "Maximum", op: "GreaterThanThreshold", threshold: 5, state: "OK", why: "Threshold Crossed: 1 datapoint was not greater than the threshold (5.0)." },
];

export async function seed(aws: Aws): Promise<void> {
  for (const s of SERIES) {
    const points = Array.from({ length: 282 }, (_, i) => point(s, last - (281 - i) * FIVE));
    for (let i = 0; i < points.length; i += 141) await put(aws, points.slice(i, i + 141));
  }
  for (const a of ALARMS) {
    await aws.json("cloudwatch", "PutMetricAlarm", { AlarmName: a.name, AlarmDescription: a.about, Namespace: "Market", MetricName: a.metric, Dimensions: a.dims.map(([Name, Value]) => ({ Name, Value })), Statistic: a.stat, Period: 300, EvaluationPeriods: 1, DatapointsToAlarm: 1, Threshold: a.threshold, ComparisonOperator: a.op, TreatMissingData: "ignore", AlarmActions: [aws.arn("sns", "ops-alerts")], Tags: [{ Key: "app", Value: "market" }] });
    if (a.state === "ALARM") await aws.json("cloudwatch", "SetAlarmState", { AlarmName: a.name, StateValue: "OK", StateReason: "Threshold Crossed: 1 datapoint [0.0] was not greater than or equal to the threshold (1.0)." });
    await aws.json("cloudwatch", "SetAlarmState", { AlarmName: a.name, StateValue: a.state, StateReason: a.why });
  }
  await aws.json("cloudwatch", "PutDashboard", { DashboardName: "market-today", DashboardBody: dashboard(aws) });
}

export const shots: Shot[] = [
  { file: "aws-cloudwatch", path: "/resources/cloudwatch/dashboards/market-today", before: (page) => page.getByText("12h", { exact: true }).first().click() },
  { file: "aws-cloudwatch-2", path: "/resources/cloudwatch/alarms/packing-dead-letters" },
];

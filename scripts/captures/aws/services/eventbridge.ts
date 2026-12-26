// EventBridge: the market bus and the rules that send its events on; the default bus keeps the timetable rules.
import type { Aws } from "../client";
import type { Shot } from "../shot";
import { order } from "../shop";

export const put = (aws: Aws, DetailType: string, Source: string, detail: object) => aws.json("events", "PutEvents", { Entries: [{ EventBusName: "market", Source, DetailType, Detail: JSON.stringify(detail) }] });

export async function seed(aws: Aws): Promise<void> {
  await aws.json("events", "CreateEventBus", { Name: "market", Description: "Everything that happens in the shop", Tags: [{ Key: "app", Value: "market" }] });
  await aws.json("events", "CreateEventBus", { Name: "suppliers", Description: "What growers and bakers send us" });
  await aws.json("sqs", "CreateQueue", { QueueName: "payment-problems", tags: { app: "market" } });
  await aws.json("sqs", "CreateQueue", { QueueName: "harvest", tags: { app: "market" } });
  await aws.json("kinesis", "CreateStream", { StreamName: "shop-events", ShardCount: 1 });
  const queue = (n: string) => aws.arn("sqs", n);
  const RULES: [name: string, about: string, pattern: object, targets: [string, object?][], bus?: string][] = [
    ["large-orders", "Orders over £100 are checked by a person", { source: ["market.orders"], "detail-type": ["Order paid"], detail: { total: [{ numeric: [">", 100] }] } }, [[aws.arn("sns", "ops-alerts")]]],
    ["chilled-first", "Orders with chilled food go to the front of the bench", { source: ["market.orders"], detail: { chilled: [true] } }, [[queue("packing-chilled")]]],
    ["refund-asked", "A customer asks for money back", { source: ["market.orders"], "detail-type": ["Refund asked"] }, [[queue("refund-log")]]],
    ["payment-declined", "Say so to the customer and the desk", { source: ["market.payments"], "detail-type": ["Card declined"] }, [[queue("payment-problems")]]],
    ["stock-low", "Tell the buyers before a shelf is empty", { source: ["market.stock"], detail: { onShelf: [{ numeric: ["<", 30] }] } }, [[aws.arn("sns", "stock-alerts")]]],
    ["keep-everything", "Every event of the shop, for the books", { source: [{ prefix: "market." }] }, [[aws.arn("kinesis", "stream/shop-events")]]],
    ["harvest-arrived", "Fruit and veg from the growers", { source: ["suppliers.growers"] }, [[queue("harvest")]], "suppliers"],
  ];
  await aws.json("sqs", "CreateQueue", { QueueName: "packing-chilled", tags: { app: "market" } });
  for (const [Name, Description, pattern, targets, bus = "market"] of RULES) {
    await aws.json("events", "PutRule", { Name, Description, EventBusName: bus, EventPattern: JSON.stringify(pattern), State: "ENABLED" });
    await aws.json("events", "PutTargets", { Rule: Name, EventBusName: bus, Targets: targets.map(([Arn], i) => ({ Id: `${i + 1}`, Arn, ...(Arn.includes(":kinesis:") ? { RoleArn: aws.arn("iam", "role/market-events") } : Arn.includes(":sqs:") ? { RetryPolicy: { MaximumRetryAttempts: 8, MaximumEventAgeInSeconds: 3600 } } : {}) })) });
  }
  await aws.json("events", "CreateArchive", { ArchiveName: "market-90-days", EventSourceArn: aws.arn("events", "event-bus/market"), Description: "Three months of shop events, to replay", RetentionDays: 90 });
  for (let n = 0; n < 6; n++) await put(aws, "Order paid", "market.orders", { orderId: order(n).id, total: order(n).total / 100, chilled: n % 2 === 0 });
}

export const shots: Shot[] = [{ file: "aws-eventbridge", path: "/resources/eventbridge/buses/market" }];

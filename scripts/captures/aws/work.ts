// What each of the shop's applications does in one go, signed with its own key and SDK: the calls Live shows.
import { Aws, sleep, xml } from "./client";
import * as apigateway from "./services/apigateway";
import { basket, orderItem, put } from "./services/dynamodb";
import * as eventbridge from "./services/eventbridge";
import { type App, callers } from "./services/iam";
import { click } from "./services/kinesis";
import * as lambda from "./services/lambda";
import * as logs from "./services/logs";
import { receipt } from "./services/s3";
import { onItsWay } from "./services/ses";
import * as sqs from "./services/sqs";
import * as stepfunctions from "./services/stepfunctions";
import { order, PRODUCTS } from "./shop";

const endpoint = process.argv[2];
if (!endpoint) throw new Error("the first argument is the server's endpoint");
export const root = new Aws(endpoint, xml(await new Aws(endpoint, "").query("sts", "GetCallerIdentity"), "Account"));
const keys = await callers(root);
export const as = (app: App) => root.as(keys[app]);

export const web = async (n: number) => {
  const aws = as("web-shop");
  const p = PRODUCTS[(n * 7) % PRODUCTS.length]!;
  await aws.json("dynamodb", "GetItem", { TableName: "products", Key: { sku: { S: p.sku } } });
  if (n % 2 === 0) await aws.json("kinesis", "PutRecords", { StreamName: "clickstream", Records: [click(n), click(n + 3), click(n + 4)] });
  if (n % 3 === 0) await aws.s3("GET", `/market-product-photos/products/${p.name.toLowerCase().replaceAll(" ", "-")}.jpg`);
  if (n % 3 === 1) await eventbridge.put(aws, "Basket changed", "market.web", { sku: p.sku, qty: 1 + (n % 3) });
  if (n % 5 === 0) await put(aws, "baskets", basket(n % 14));
  if (n % 7 === 3) await logs.run(aws, "/market/web", n);
  if (n % 23 === 0) await aws.json("ssm", "GetParameter", { Name: "/market/web/free-delivery-from" });
  if (n % 6 === 0) await apigateway.run(root, n);
};

/** The `k`th order after the shop's data was made: kept, announced, sent to the bench, its receipt stored and a mail written. */
export const placeOrder = async (k: number) => {
  const aws = as("orders-api");
  const o = order(-1 - k);
  await put(aws, "orders", orderItem(-1 - k));
  await aws.query("sns", "Publish", { TopicArn: aws.arn("sns", "order-events"), Subject: `Order ${o.id} paid`, Message: JSON.stringify({ event: "order.paid", orderId: o.id, customer: o.customer.name, placedAt: o.placed, lines: o.lines, total: o.total }), ...eventNamed("order.paid") });
  await eventbridge.put(aws, "Order paid", "market.orders", { orderId: o.id, total: o.total / 100, chilled: k % 2 === 0 });
  await sqs.pack(aws, -1 - k);
  await aws.s3("PUT", `/market-receipts/receipts/${o.placed.slice(0, 7).replace("-", "/")}/${o.id}.pdf`, receipt(-1 - k), { "content-type": "application/pdf" });
  if (k % 4 === 0) await onItsWay(aws, 9 - ((k / 4) % 4));
};

/** Every twelfth time a new order; else a customer looks at one, and a slot is held. */
export const orders = async (n: number) => {
  if (n % 12 === 0) return placeOrder(n / 12);
  const aws = as("orders-api");
  const o = order(n % 12);
  if (n % 2 === 0) await aws.json("dynamodb", "GetItem", { TableName: "orders", Key: { orderId: { S: o.id } } });
  await aws.query("sns", "Publish", { TopicArn: aws.arn("sns", "order-events"), Message: JSON.stringify({ event: "order.viewed", orderId: o.id }), ...eventNamed("order.viewed") });
  await eventbridge.put(aws, "Slot held", "market.orders", { orderId: o.id, slot: o.slot });
  if (n % 3 === 0) await logs.run(aws, "/market/orders", n);
};
const eventNamed = (event: string) => ({ "MessageAttributes.entry.1.Name": "event", "MessageAttributes.entry.1.Value.DataType": "String", "MessageAttributes.entry.1.Value.StringValue": event });

/** Takes up to `most` messages of a queue and deletes them, as long as it holds more than `leave`. */
async function take(aws: Aws, queue: string, most: number, leave = 0): Promise<void> {
  const QueueUrl = aws.queue(queue);
  if (leave > 0) {
    const { Attributes } = await aws.json("sqs", "GetQueueAttributes", { QueueUrl, AttributeNames: ["ApproximateNumberOfMessages"] });
    if (Number(Attributes.ApproximateNumberOfMessages) <= leave) return;
  }
  const got = await aws.json("sqs", "ReceiveMessage", { QueueUrl, MaxNumberOfMessages: most });
  for (const m of got.Messages ?? []) await aws.json("sqs", "DeleteMessage", { QueueUrl, ReceiptHandle: m.ReceiptHandle });
}

export const packing = async (n: number) => {
  const aws = as("packing-app");
  await take(aws, "packing", 1, 9);
  if (n % 3 === 0) await take(aws, "packing-chilled", 2, 4);
  if (n % 4 === 1) await logs.run(aws, "/market/packing", n);
  // Its policy does not allow this one: IAM (soft) lets it through and Live says AWS would not.
  if (n % 14 === 5) await aws.query("sns", "Publish", { TopicArn: aws.arn("sns", "stock-alerts"), Message: "Bench 2 is out of cold packs" });
  await aws.json("dynamodb", "UpdateItem", { TableName: "orders", Key: { orderId: { S: order(4 + (n % 4)).id } }, UpdateExpression: "SET #s = :s", ExpressionAttributeNames: { "#s": "status" }, ExpressionAttributeValues: { ":s": { S: "packing" } } });
};

export const courier = async (n: number) => {
  const aws = as("courier-app");
  await aws.query("sns", "Publish", { TopicArn: aws.arn("sns", "delivery-updates"), Message: JSON.stringify({ van: `van-${1 + (n % 3)}`, orderId: order(8 + (n % 4)).id, stop: 1 + (n % 14) }) });
  if (n % 2 === 0) await aws.json("dynamodb", "Query", { TableName: "delivery-slots", KeyConditionExpression: "#d = :d", ExpressionAttributeNames: { "#d": "day" }, ExpressionAttributeValues: { ":d": { S: new Date().toISOString().slice(0, 10) } } });
  if (n % 4 === 0) await take(aws, "deliveries", 1, 6);
  if (n % 5 === 2) await logs.run(aws, "/market/couriers", n);
};

export const payments = async (n: number) => {
  const aws = as("payments");
  if (n % 3 === 0) await aws.json("secrets", "GetSecretValue", { SecretId: "market/payments/provider" });
  if (n % 2 === 0) await aws.json("kms", "GenerateDataKey", { KeyId: "alias/market-payments", KeySpec: "AES_256" });
  await eventbridge.put(aws, n % 19 === 7 ? "Card declined" : "Card charged", "market.payments", { orderId: order(n % 10).id });
};

export const office = async (n: number) => {
  const aws = as("back-office");
  await aws.json("dynamodb", "Query", { TableName: "orders", IndexName: "by-status", KeyConditionExpression: "#s = :s", ExpressionAttributeNames: { "#s": "status" }, ExpressionAttributeValues: { ":s": { S: "packing" } } });
  if (n % 3 === 0) await aws.s3("GET", "/market-exports?list-type=2&prefix=sales/");
  if (n % 2 === 0) await take(aws, "delivery-log", 5, 11);
  await take(aws, "stock-updates", 2, 7);
  if (n % 4 === 0) await lambda.run(aws, n / 4);
};

/** Fulfilment: an order starts, and at the bench the one that waited longest is packed when three others wait. */
export const fulfil = async (n: number) => {
  if (n < 18) await stepfunctions.start(as("orders-api"), 9 - n, n === 5);
  if (n > 3) await stepfunctions.packOne(as("packing-app"), `bench-${1 + (n % 3)}`);
};

/** Runs `work` about every `ms`, a little unevenly, until the end; a failure is printed and does not stop the shop. */
export async function every(name: string, ms: number, work: (n: number) => Promise<unknown>, end: number): Promise<void> {
  for (let n = 0; Date.now() < end; n++) {
    await work(n).catch((e: Error) => console.error(`${name}: ${e.message.slice(0, 300)}`));
    await sleep(ms * (0.6 + 0.8 * Math.abs(Math.sin(n * 2.3))));
  }
}

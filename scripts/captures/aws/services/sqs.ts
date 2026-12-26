// SQS: the jobs waiting to be done. packing, deliveries, refunds and the rest come from the stacks; the packing queue has a message
// that failed five times and was moved to its dead-letter queue.
import type { Aws } from "../client";
import type { Shot } from "../shot";
import { order } from "../shop";

/** Before the traffic: the queues no stack makes, and the message nobody could pack. */
export async function seed(aws: Aws): Promise<void> {
  for (const [QueueName, Attributes] of [["delivery-log", {}], ["refund-log", {}], ["address-checks", { DelaySeconds: "30" }], ["photo-uploads", { VisibilityTimeout: "120" }]] as const) await aws.json("sqs", "CreateQueue", { QueueName, Attributes, tags: { app: "market" } });
  const packing = aws.queue("packing");
  await aws.json("sqs", "SendMessage", { QueueUrl: packing, MessageBody: JSON.stringify({ orderId: "MK-20391", problem: "crate has no label", lines: [{ sku: "FV-LEM-4", qty: 0 }] }, null, 2), MessageAttributes: { event: { DataType: "String", StringValue: "order.paid" } } });
  for (let i = 0; i < 7; i++) await aws.json("sqs", "ReceiveMessage", { QueueUrl: packing, VisibilityTimeout: 0, WaitTimeSeconds: 0 });
}

const job = (n: number) => {
  const o = order(n);
  return { orderId: o.id, customer: o.customer.name, bags: 1 + Math.ceil(o.lines.length / 3), chilled: o.lines.some((l) => l.sku.startsWith("DY-")), slot: o.slot, lines: o.lines.map((l) => ({ sku: l.sku, qty: l.qty })) };
};

/** A packing job for the `n`th newest order. */
export const pack = (aws: Aws, n: number) => aws.json("sqs", "SendMessage", { QueueUrl: aws.queue("packing"), MessageBody: JSON.stringify(job(n)), MessageAttributes: { event: { DataType: "String", StringValue: "order.paid" }, bench: { DataType: "Number", StringValue: String(1 + (n % 4)) } } });

export async function fill(aws: Aws): Promise<void> {
  for (let n = 9; n >= 0; n--) await pack(aws, n);
  const send = (queue: string, body: object, more: object = {}) => aws.json("sqs", "SendMessage", { QueueUrl: aws.queue(queue), MessageBody: JSON.stringify(body), ...more });
  for (let n = 4; n < 10; n++) await send("deliveries", { orderId: order(n).id, to: order(n).customer.town, slot: order(n).slot, van: `van-${1 + (n % 3)}` });
  for (const [n, reason] of [[14, "Two yoghurts arrived open"], [17, "Bread was missing"], [22, "Order cancelled before packing"]] as const) await send("refunds", { orderId: order(n).id, amount: order(n).lines[0]!.price, reason });
  for (let n = 0; n < 5; n++) await send("delivery-routes.fifo", { van: `van-${1 + (n % 3)}`, stop: n + 1, orderId: order(4 + n).id }, { MessageGroupId: `van-${1 + (n % 3)}` });
  for (let n = 0; n < 4; n++) await send("address-checks", { orderId: order(n).id, address: `${12 + n * 7} ${order(n).customer.town}` });
}

export const shots: Shot[] = [
  { file: "aws-sqs", path: "/resources/sqs/queues/packing?view=messages", before: async (page) => {
  await page.getByText("Poll for messages", { exact: true }).click();
  await page.getByTestId("polled").waitFor();
  await page.evaluate(() => scrollTo(0, 0));
  } },
  { file: "aws-sqs-2", path: "/resources/sqs/queues" },
];

// SNS: what the shop announces, and who listens. order-events, stock-alerts and delivery-updates come from the stacks.
import { type Aws, entries, xml } from "../client";
import { type Shot, scrollTo } from "../shot";

const policy = (aws: Aws, queue: string, topic: string) => JSON.stringify({ Version: "2012-10-17", Statement: [{ Effect: "Allow", Principal: { Service: "sns.amazonaws.com" }, Action: "sqs:SendMessage", Resource: aws.arn("sqs", queue), Condition: { ArnEquals: { "aws:SourceArn": aws.arn("sns", topic) } } }] });

export async function seed(aws: Aws): Promise<void> {
  for (const [name, title] of [["refund-events", "Market refunds"], ["ops-alerts", "Market alerts"], ["price-changes", "Market prices"], ["newsletter-signups", "Market newsletter"]] as const) await aws.query("sns", "CreateTopic", { Name: name, ...entries("Attributes", { DisplayName: title }) });
  await aws.query("sns", "CreateTopic", { Name: "van-positions.fifo", ...entries("Attributes", { FifoTopic: "true", ContentBasedDeduplication: "true" }) });
  const subscribe = async (topic: string, protocol: string, endpoint: string, attributes: Record<string, string> = {}) =>
    xml(await aws.query("sns", "Subscribe", { TopicArn: aws.arn("sns", topic), Protocol: protocol, Endpoint: endpoint, ReturnSubscriptionArn: "true", ...entries("Attributes", attributes) }), "SubscriptionArn");
  const queue = async (topic: string, name: string, filter?: object) => {
    await aws.json("sqs", "SetQueueAttributes", { QueueUrl: aws.queue(name), Attributes: { Policy: policy(aws, name, topic) } });
    await subscribe(topic, "sqs", aws.arn("sqs", name), { RawMessageDelivery: "true", ...(filter ? { FilterPolicy: JSON.stringify(filter) } : {}) });
  };
  await queue("order-events", "stock-updates", { event: ["order.paid", "order.cancelled"] });
  await queue("order-events", "emails", { event: ["order.paid", "order.refunded"] });
  await queue("delivery-updates", "delivery-log");
  await subscribe("refund-events", "email", "accounts@example.com");
  await subscribe("order-events", "email", "orders-desk@example.com");
  await subscribe("stock-alerts", "email", "buyers@example.com");
  await subscribe("ops-alerts", "email", "on-call@example.com");
  await subscribe("ops-alerts", "lambda", aws.arn("lambda", "function:stock-alert"));
}

export const shots: Shot[] = [
  { file: "aws-sns", path: "/resources/sns/topics/order-events", before: (page) => scrollTo(page, "Access policy", 180) },
];

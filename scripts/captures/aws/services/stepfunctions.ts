// Step Functions: order-fulfilment, from the paid order to the van, with runs that finished, are waiting at the packing bench, and
// one whose card was declined.
import { type Aws, sleep, until } from "../client";
import { type Shot, scrollTo } from "../shot";
import { order } from "../shop";

const definition = (aws: Aws, heartbeat: number) => ({
  Comment: "From a paid order to the van",
  StartAt: "ReserveStock",
  States: {
    ReserveStock: {
      Type: "Task",
      Comment: "Set the first line's stock aside",
      Resource: "arn:aws:states:::dynamodb:updateItem",
      Parameters: { TableName: "stock", Key: { sku: { "S.$": "$.lines[0].sku" } }, UpdateExpression: "ADD reserved :one", ExpressionAttributeValues: { ":one": { N: "1" } } },
      ResultPath: null,
      Next: "TakePayment",
    },
    TakePayment: {
      Type: "Task",
      Resource: "arn:aws:states:::lambda:invoke",
      Parameters: { FunctionName: "take-payment", "Payload.$": "$" },
      ResultSelector: { "paymentId.$": "$.Payload.paymentId" },
      ResultPath: "$.payment",
      Retry: [{ ErrorEquals: ["Lambda.ServiceException", "Lambda.TooManyRequestsException"], IntervalSeconds: 1, MaxAttempts: 3, BackoffRate: 2 }],
      Catch: [{ ErrorEquals: ["CardDeclined"], ResultPath: "$.problem", Next: "ReleaseStock" }],
      Next: "AnythingChilled",
    },
    AnythingChilled: { Type: "Choice", Choices: [{ Variable: "$.chilled", BooleanEquals: true, Next: "AddColdPack" }], Default: "PackBags" },
    AddColdPack: { Type: "Pass", Result: { coldPacks: 1 }, ResultPath: "$.extras", Next: "PackBags" },
    PackBags: { Type: "Task", Comment: "A person at the bench says when it is done", Resource: aws.arn("states", "activity:pack-bags"), HeartbeatSeconds: heartbeat, ResultPath: "$.packed", Next: "SendOut" },
    SendOut: {
      Type: "Parallel",
      ResultPath: null,
      Branches: [
        { StartAt: "GiveToCourier", States: { GiveToCourier: { Type: "Task", Resource: "arn:aws:states:::sqs:sendMessage", Parameters: { QueueUrl: aws.queue("deliveries"), "MessageBody.$": "States.JsonToString($)" }, End: true } } },
        { StartAt: "TellCustomer", States: { TellCustomer: { Type: "Task", Resource: "arn:aws:states:::sns:publish", Parameters: { TopicArn: aws.arn("sns", "delivery-updates"), "Message.$": "States.Format('{} is on its way', $.orderId)" }, End: true } } },
      ],
      Next: "OnItsWay",
    },
    OnItsWay: { Type: "Succeed" },
    ReleaseStock: { Type: "Task", Resource: "arn:aws:states:::dynamodb:updateItem", Parameters: { TableName: "stock", Key: { sku: { "S.$": "$.lines[0].sku" } }, UpdateExpression: "ADD reserved :less", ExpressionAttributeValues: { ":less": { N: "-1" } } }, ResultPath: null, Next: "CardDeclined" },
    CardDeclined: { Type: "Fail", Error: "CardDeclined", Cause: "The bank declined the card; the customer was asked for another" },
  },
});

const input = (n: number, declined = false) => {
  const o = order(n);
  return { orderId: o.id, customer: o.customer.email, chilled: o.lines.some((l) => l.sku.startsWith("DY-")), slot: o.slot, total: o.total, card: declined ? "declined" : "kept", lines: o.lines.map((l) => ({ sku: l.sku, qty: l.qty })) };
};

const machine = (aws: Aws) => aws.arn("states", "stateMachine:order-fulfilment");
export const execution = (aws: Aws, n: number) => aws.arn("states", `execution:order-fulfilment:${order(n).id}`);
export const start = (aws: Aws, n: number, declined = false) => aws.json("states", "StartExecution", { stateMachineArn: machine(aws), name: order(n).id, input: JSON.stringify(input(n, declined)) });

/** The bench: takes the next waiting order and says it is packed. */
export async function packOne(aws: Aws, bench: string): Promise<boolean> {
  const task = await aws.json("states", "GetActivityTask", { activityArn: aws.arn("states", "activity:pack-bags"), workerName: bench });
  if (!task.taskToken) return false;
  await sleep(300);
  await aws.json("states", "SendTaskSuccess", { taskToken: task.taskToken, output: JSON.stringify({ bags: 2, bench }) });
  return true;
}

const status = async (aws: Aws, n: number) => (await aws.json("states", "DescribeExecution", { executionArn: execution(aws, n) })).status as string;

export async function seed(aws: Aws): Promise<void> {
  const roleArn = aws.arn("iam", "role/market-fulfilment");
  for (const name of ["pack-bags", "load-van"]) await aws.json("states", "CreateActivity", { name });
  const made = await aws.json("states", "CreateStateMachine", { name: "order-fulfilment", roleArn, definition: JSON.stringify(definition(aws, 1800), null, 2), publish: true, versionDescription: "Cold packs for chilled orders", tags: [{ key: "app", value: "market" }] });
  await aws.json("states", "UpdateStateMachine", { stateMachineArn: made.stateMachineArn, definition: JSON.stringify(definition(aws, 3600), null, 2), publish: true, versionDescription: "An hour at the bench before it times out" });
  const simple = (Comment: string, steps: string[]) => JSON.stringify({ Comment, StartAt: steps[0], States: Object.fromEntries(steps.map((s, i) => [s, { Type: "Pass", ...(i < steps.length - 1 ? { Next: steps[i + 1] } : { End: true }) }])) });
  for (const [name, about, steps, type] of [["refund-order", "Gives the money back and tells the customer", ["CheckOrder", "ReturnMoney", "TellCustomer"], "STANDARD"], ["new-product", "Photos, price and shelf for a new product", ["ResizePhotos", "SetPrice", "PutOnShelf"], "STANDARD"], ["basket-reminder", "Writes about a basket left behind", ["ReadBasket", "WriteEmail"], "EXPRESS"]] as const) await aws.json("states", "CreateStateMachine", { name, roleArn, type, definition: simple(about, [...steps]) });
  for (const n of [14, 17, 22]) await aws.json("states", "StartExecution", { stateMachineArn: aws.arn("states", "stateMachine:refund-order"), name: `refund-${order(n).id}`, input: JSON.stringify({ orderId: order(n).id }) });

  // Finished runs, oldest first; one declined; then orders at the bench.
  for (const n of [15, 14, 13, 12, 11, 10]) {
    const declined = n === 12;
    await start(aws, n, declined);
    if (!declined) await until("a bag to pack", () => packOne(aws, `bench-${1 + (n % 3)}`));
    await until(`run ${n}`, async () => (await status(aws, n)) !== "RUNNING");
  }
}

export const shots: Shot[] = [
  { file: "aws-step-functions", path: (aws) => `/resources/stepfunctions/executions/${encodeURIComponent(execution(aws, 10))}`, before: (page) => scrollTo(page, /steps succeeded\. Choose/, 30) },
  { file: "aws-step-functions-2", path: "/resources/stepfunctions/machines/order-fulfilment", before: (page) => scrollTo(page, "Details") },
];

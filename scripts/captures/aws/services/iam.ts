// IAM: the people and the applications of the shop, their groups, roles and policies. Each application gets an access key: the
// traffic is signed with it, so Live names its caller.
import { type Aws, type Caller, SDK, tagList, xml, xmlAll } from "../client";
import { type Shot, scrollTo } from "../shot";

const doc = (statements: object[]) => JSON.stringify({ Version: "2012-10-17", Statement: statements }, null, 2);
const allow = (Sid: string, Action: string[], Resource: string | string[], more: object = {}) => ({ Sid, Effect: "Allow", Action, Resource, ...more });

/** The applications, and the SDK each is written with. */
export const APPS = { "web-shop": SDK.js, "orders-api": SDK.go, "packing-app": SDK.python, "courier-app": SDK.java, "back-office": SDK.js, "payments": SDK.go } as const;
export type App = keyof typeof APPS;

const people = [
  { name: "maya.lindgren", group: "developers" },
  { name: "theo.marsh", group: "developers" },
  { name: "ines.duarte", group: "operations" },
  { name: "owen.price", group: "support" },
];

function policies(aws: Aws): Record<string, { about: string; statements: object[] }> {
  const { arn } = aws;
  const a = (s: string, r: string) => arn.call(aws, s, r);
  return {
    "market-browse-and-buy": {
      about: "What the web shop may do: read the catalogue, keep baskets, record clicks",
      statements: [
        allow("ReadCatalogue", ["dynamodb:GetItem", "dynamodb:BatchGetItem", "dynamodb:Query"], [a("dynamodb", "table/products"), a("dynamodb", "table/stock"), a("dynamodb", "table/delivery-slots")]),
        allow("KeepBaskets", ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem"], [a("dynamodb", "table/baskets"), a("dynamodb", "table/sessions")]),
        allow("ReadPhotos", ["s3:GetObject", "s3:ListBucket"], ["arn:aws:s3:::market-product-photos", "arn:aws:s3:::market-product-photos/*"]),
        allow("RecordClicks", ["kinesis:PutRecord", "kinesis:PutRecords"], a("kinesis", "stream/clickstream")),
        allow("PutShopEvents", ["events:PutEvents"], a("events", "event-bus/market")),
        allow("WriteLogs", ["logs:PutLogEvents"], a("logs", "log-group:/market/web:*")),
        allow("ReadSettings", ["ssm:GetParameter", "ssm:GetParametersByPath"], a("ssm", "parameter/market/web/*")),
      ],
    },
    "market-take-orders": {
      about: "What the orders API may do: write orders, announce them, start fulfilment",
      statements: [
        allow("WriteOrders", ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:Query"], [a("dynamodb", "table/orders"), a("dynamodb", "table/orders/index/*"), a("dynamodb", "table/stock")]),
        allow("AnnounceOrders", ["sns:Publish"], a("sns", "order-events")),
        allow("StartFulfilment", ["states:StartExecution"], a("states", "stateMachine:order-fulfilment")),
        allow("PutShopEvents", ["events:PutEvents"], a("events", "event-bus/market")),
        allow("SendMail", ["ses:SendEmail"], "*"),
        allow("SendToBench", ["sqs:SendMessage"], a("sqs", "packing")),
        allow("WriteLogs", ["logs:PutLogEvents"], a("logs", "log-group:/market/orders:*")),
        allow("StoreReceipts", ["s3:PutObject", "s3:GetObject"], "arn:aws:s3:::market-receipts/*"),
      ],
    },
    "market-pack-bags": {
      about: "What the packing app may do: take packing jobs and mark orders packed",
      statements: [
        allow("TakeJobs", ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes", "sqs:ChangeMessageVisibility"], [a("sqs", "packing"), a("sqs", "packing-chilled")]),
        allow("WriteLogs", ["logs:PutLogEvents"], a("logs", "log-group:/market/packing:*")),
        allow("MarkPacked", ["dynamodb:UpdateItem"], [a("dynamodb", "table/orders"), a("dynamodb", "table/stock")]),
        allow("AnswerFulfilment", ["states:GetActivityTask"], a("states", "activity:pack-bags")),
        allow("FinishPacking", ["states:SendTaskSuccess", "states:SendTaskHeartbeat"], "*"),
      ],
    },
    "market-deliver": {
      about: "What the courier app may do: take deliveries and say where they are",
      statements: [
        allow("TakeDeliveries", ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes"], a("sqs", "deliveries")),
        allow("SayWhere", ["sns:Publish"], a("sns", "delivery-updates")),
        allow("ReadSlots", ["dynamodb:Query", "dynamodb:UpdateItem"], a("dynamodb", "table/delivery-slots")),
        allow("WriteLogs", ["logs:PutLogEvents"], a("logs", "log-group:/market/couriers:*")),
      ],
    },
    "market-take-payments": {
      about: "What the payments service may do: read its own secret, open card tokens, settle refunds",
      statements: [
        allow("ReadProviderKey", ["secretsmanager:GetSecretValue"], a("secretsmanager", "secret:market/payments/*")),
        allow("OpenTokens", ["kms:Encrypt", "kms:Decrypt", "kms:GenerateDataKey"], a("kms", "key/*")),
        allow("SettleRefunds", ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:SendMessage"], a("sqs", "refunds")),
        allow("PutPaymentEvents", ["events:PutEvents"], a("events", "event-bus/market")),
      ],
    },
    "market-run-the-office": {
      about: "What the back office may do: read orders, exports and metrics, change stock",
      statements: [
        allow("ReadEverything", ["dynamodb:Query", "dynamodb:Scan", "dynamodb:GetItem", "s3:GetObject", "s3:ListBucket", "cloudwatch:GetMetricData", "cloudwatch:PutMetricData", "logs:FilterLogEvents", "lambda:InvokeFunction"], "*"),
        allow("KeepTheBooks", ["sqs:ReceiveMessage", "sqs:DeleteMessage", "sqs:GetQueueAttributes"], [a("sqs", "delivery-log"), a("sqs", "stock-updates"), a("sqs", "refund-log")]),
        allow("ChangeStock", ["dynamodb:UpdateItem"], [a("dynamodb", "table/stock"), a("dynamodb", "table/products")]),
      ],
    },
    "market-read-only": { about: "Look at anything, change nothing", statements: [allow("Look", ["s3:Get*", "s3:List*", "sqs:Get*", "sqs:List*", "dynamodb:Describe*", "dynamodb:List*", "logs:Get*", "logs:Describe*"], "*")] },
  };
}

const GRANTS: Record<App, string> = { "web-shop": "market-browse-and-buy", "orders-api": "market-take-orders", "packing-app": "market-pack-bags", "courier-app": "market-deliver", "back-office": "market-run-the-office", "payments": "market-take-payments" };

const ROLES: [name: string, service: string, about: string, grant: string][] = [
  ["market-functions", "lambda", "Runs the shop's Lambda functions", "market-take-orders"],
  ["market-fulfilment", "states", "Runs the order fulfilment steps", "market-take-orders"],
  ["market-schedules", "scheduler", "Starts the nightly jobs", "market-run-the-office"],
  ["market-events", "events", "Delivers events from the market bus to their targets", "market-take-orders"],
  ["market-gateway", "apigateway", "Writes API Gateway's access logs", "market-read-only"],
  ["market-tasks", "ecs-tasks", "What the shop's containers may do", "market-browse-and-buy"],
];

export async function seed(aws: Aws): Promise<void> {
  const iam = (action: string, input: Record<string, string>) => aws.query("iam", action, input);
  await iam("CreateAccountAlias", { AccountAlias: "market-shop" });
  const arns: Record<string, string> = {};
  for (const [name, p] of Object.entries(policies(aws))) {
    arns[name] = xml(await iam("CreatePolicy", { PolicyName: name, Description: p.about, PolicyDocument: doc(p.statements), ...tagList({ app: "market" }) }), "Arn");
  }
  for (const [name, service, about, grant] of ROLES) {
    await iam("CreateRole", { RoleName: name, Description: about, AssumeRolePolicyDocument: doc([{ Effect: "Allow", Principal: { Service: `${service}.amazonaws.com` }, Action: "sts:AssumeRole" }]), ...tagList({ app: "market" }) });
    await iam("AttachRolePolicy", { RoleName: name, PolicyArn: arns[grant]! });
  }
  for (const [group, grant] of [["developers", "market-run-the-office"], ["operations", "market-run-the-office"], ["support", "market-read-only"]] as const) {
    await iam("CreateGroup", { GroupName: group });
    await iam("AttachGroupPolicy", { GroupName: group, PolicyArn: arns[grant]! });
  }
  for (const p of people) {
    await iam("CreateUser", { UserName: p.name, ...tagList({ team: p.group }) });
    await iam("AddUserToGroup", { GroupName: p.group, UserName: p.name });
    await iam("CreateLoginProfile", { UserName: p.name, Password: `${crypto.randomUUID()}Aa1!` });
  }
  for (const app of Object.keys(APPS) as App[]) {
    await iam("CreateUser", { UserName: app, Path: "/apps/", ...tagList({ app: "market", kind: "application" }) });
    await iam("AttachUserPolicy", { UserName: app, PolicyArn: arns[GRANTS[app]]! });
    await iam("CreateAccessKey", { UserName: app });
  }
  // The orders API also keeps one small policy of its own, and a second version of the policy it shares.
  await iam("PutUserPolicy", { UserName: "orders-api", PolicyName: "check-delivery-slots", PolicyDocument: doc([allow("ReadSlots", ["dynamodb:Query"], aws.arn("dynamodb", "table/delivery-slots"))]) });
}

/** The applications' callers, read back from IAM: each signs with the key it was given. */
export async function callers(aws: Aws): Promise<Record<App, Caller>> {
  const out = {} as Record<App, Caller>;
  for (const app of Object.keys(APPS) as App[]) out[app] = { key: xmlAll(await aws.query("iam", "ListAccessKeys", { UserName: app }), "AccessKeyId")[0]!, agent: APPS[app] };
  return out;
}

export const shots: Shot[] = [
  { file: "aws-iam", path: (aws) => `/resources/iam/policies/${encodeURIComponent(aws.arn("iam", "policy/market-take-orders"))}`, before: (page) => scrollTo(page, /^Entities attached/) },
  { file: "aws-iam-2", path: "/resources/iam" },
  { file: "aws-sts", path: "/resources/sts?account=market-shop&roleName=market-fulfilment" },
];

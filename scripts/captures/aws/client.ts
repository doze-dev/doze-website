// A small client for doze-cloud: enough of each AWS wire protocol to seed it with plain fetch, no SDK and no AWS CLI.
// doze-cloud trusts any key by default (`--auth trust`), so a call carries a credential scope and no real signature.
export type Json = Record<string, any>;

/** Who makes a call: an access key and the SDK its user agent names. */
export type Caller = { key: string; agent: string };

const JSON_APIS: Record<string, [signing: string, target: string, version: string]> = {
  sqs: ["sqs", "AmazonSQS", "1.0"],
  dynamodb: ["dynamodb", "DynamoDB_20120810", "1.0"],
  states: ["states", "AWSStepFunctions", "1.0"],
  events: ["events", "AWSEvents", "1.1"],
  kinesis: ["kinesis", "Kinesis_20131202", "1.1"],
  kms: ["kms", "TrentService", "1.1"],
  secrets: ["secretsmanager", "secretsmanager", "1.1"],
  ssm: ["ssm", "AmazonSSM", "1.1"],
  logs: ["logs", "Logs_20140328", "1.1"],
  ecr: ["ecr", "AmazonEC2ContainerRegistry_V20150921", "1.1"],
  ecs: ["ecs", "AmazonEC2ContainerServiceV20141113", "1.1"],
  cloudwatch: ["monitoring", "GraniteServiceVersion20100801", "1.0"],
};
const QUERY_APIS: Record<string, [signing: string, version: string]> = {
  sns: ["sns", "2010-03-31"],
  iam: ["iam", "2010-05-08"],
  sts: ["sts", "2011-06-15"],
  cloudformation: ["cloudformation", "2010-05-15"],
  email: ["ses", "2010-12-01"],
};

export const SDK = {
  js: "aws-sdk-js/3.716.0 ua/2.1 os/linux lang/js md/nodejs#22.12.0 api/client#3.716.0",
  go: "aws-sdk-go-v2/1.32.7 ua/2.1 os/linux lang/go#1.23.4 md/GOOS#linux md/GOARCH#arm64",
  python: "Boto3/1.35.87 md/Botocore#1.35.87 ua/2.0 os/linux#6.6 md/arch#aarch64 lang/python#3.13.1 md/pyimpl#CPython",
  java: "aws-sdk-java/2.29.43 md/io#sync ua/2.1 os/Linux#6.6 lang/java#21.0.5",
  cli: "aws-cli/2.22.23 md/awscrt#0.23.4 ua/2.0 os/linux#6.6 md/arch#aarch64 lang/python#3.12.6 md/pyimpl#CPython",
};

/** The calls that make something: with a pace set, each waits a little first, so what the shop has was not all made in one second. */
const MAKES = /^(\w+ (Create|PutParameter|PutRule|PutMetricAlarm|RegisterTask|EnableKey|AddPermission)|S3 PUT|POST \/(v2|restapis|schedule|usageplans|apikeys|2015-03-31\/functions$|2015-03-31\/event))/;

export class Aws {
  /** The mean wait before each thing that is made, in ms (0: none). */
  static pace = 0;
  /** The address the server is shown as, when a throwaway one runs on other ports than the default: it goes into queue URLs. */
  static shownAs = process.env.SHOWN_AS ?? "";

  constructor(readonly endpoint: string, readonly account: string, readonly caller: Caller = { key: "AKIAMARKETSETUP00001", agent: SDK.cli }, readonly region = "us-east-1") {}

  as(caller: Caller): Aws {
    return new Aws(this.endpoint, this.account, caller, this.region);
  }

  arn(service: string, rest: string): string {
    return `arn:aws:${service}:${service === "iam" || service === "s3" ? "" : this.region}:${service === "s3" ? "" : this.account}:${rest}`;
  }

  queue(name: string): string {
    return `${Aws.shownAs ? `http://${Aws.shownAs}` : this.endpoint}/${this.account}/${name}`;
  }

  private headers(signing: string): Record<string, string> {
    const at = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
    return {
      authorization: `AWS4-HMAC-SHA256 Credential=${this.caller.key}/${at.slice(0, 8)}/${this.region}/${signing}/aws4_request, SignedHeaders=host;x-amz-date, Signature=${"0".repeat(64)}`,
      "x-amz-date": at,
      "x-amz-content-sha256": "UNSIGNED-PAYLOAD",
      "user-agent": this.caller.agent,
      ...(Aws.shownAs ? { host: Aws.shownAs } : {}),
    };
  }

  private async send(what: string, path: string, init: { method: string; headers: Record<string, string>; body?: string | Uint8Array }): Promise<Response> {
    if (Aws.pace > 0 && MAKES.test(what)) await sleep(Aws.pace * (0.3 + 1.4 * Math.random()));
    const r = await fetch(`${this.endpoint}${path}`, init as RequestInit);
    if (!r.ok) throw new Error(`${what}: ${r.status} ${(await r.text()).slice(0, 600)}`);
    return r;
  }

  /** A call of a JSON API: `json("sqs", "CreateQueue", { QueueName })`. */
  async json(api: string, action: string, input: Json = {}): Promise<Json> {
    const [signing, target, version] = JSON_APIS[api]!;
    const r = await this.send(`${api} ${action}`, "/", { method: "POST", headers: { ...this.headers(signing), "content-type": `application/x-amz-json-${version}`, "x-amz-target": `${target}.${action}` }, body: JSON.stringify(input) });
    const text = await r.text();
    return text ? JSON.parse(text) : {};
  }

  /** A call of a query API, its input as flat members (`Attributes.entry.1.key`); answers the XML. */
  async query(api: string, action: string, input: Record<string, string> = {}): Promise<string> {
    const [signing, version] = QUERY_APIS[api]!;
    const body = new URLSearchParams({ Action: action, Version: version, ...input }).toString();
    const r = await this.send(`${api} ${action}`, "/", { method: "POST", headers: { ...this.headers(signing), "content-type": "application/x-www-form-urlencoded; charset=utf-8" }, body });
    return r.text();
  }

  /** A call of a REST API (Lambda, API Gateway, Scheduler, SES v2). */
  async rest(signing: string, method: string, path: string, input?: unknown, headers: Record<string, string> = {}): Promise<Json> {
    const body = input === undefined ? undefined : JSON.stringify(input);
    const r = await this.send(`${method} ${path}`, path, { method, headers: { ...this.headers(signing), "content-type": "application/json", ...headers }, body });
    const text = await r.text();
    try {
      return text ? JSON.parse(text) : {};
    } catch {
      return { text };
    }
  }

  /** A call of S3, path-style: `s3("PUT", "/market-exports/sales.csv", bytes)`. */
  async s3(method: string, path: string, body?: string | Uint8Array, headers: Record<string, string> = {}): Promise<string> {
    const r = await this.send(`S3 ${method} ${path}`, path, { method, headers: { ...this.headers("s3"), ...headers }, body });
    return r.text();
  }

  /** The bytes of a request no SDK makes (the registry's `/v2/`). */
  raw(path: string, init: RequestInit): Promise<Response> {
    return fetch(`${this.endpoint}${path}`, init);
  }
}

/** The first `<tag>` of an XML answer. */
export const xml = (text: string, tag: string): string => new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(text)?.[1] ?? "";
/** Every `<tag>` of an XML answer. */
export const xmlAll = (text: string, tag: string): string[] => [...text.matchAll(new RegExp(`<${tag}>([^<]*)</${tag}>`, "g"))].map((m) => m[1]!);

/** `{ Attributes: { a: "1" } }` as a query API's map members: `Attributes.entry.1.key`, `Attributes.entry.1.value`. */
export const entries = (member: string, map: Record<string, string>): Record<string, string> =>
  Object.fromEntries(Object.entries(map).flatMap(([k, v], i) => [[`${member}.entry.${i + 1}.key`, k], [`${member}.entry.${i + 1}.value`, v]]));
/** Tags as a query API's list: `Tags.member.1.Key`. */
export const tagList = (tags: Record<string, string>): Record<string, string> =>
  Object.fromEntries(Object.entries(tags).flatMap(([k, v], i) => [[`Tags.member.${i + 1}.Key`, k], [`Tags.member.${i + 1}.Value`, v]]));

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Waits until `probe` answers something truthy. */
export async function until<T>(what: string, probe: () => Promise<T | undefined | false>, ms = 30_000): Promise<T> {
  const end = Date.now() + ms;
  for (;;) {
    const got = await probe();
    if (got) return got;
    if (Date.now() > end) throw new Error(`${what} did not happen in ${ms} ms`);
    await sleep(150);
  }
}

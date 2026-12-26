// Fills an empty doze-cloud with Market, a small online grocery shop, for the site's captures.
//   bun scripts/captures/aws/seed.ts <endpoint> <folder of product photos, named by sku: FV-TOM-V.jpg> [pace in ms]
// With a pace (2500 takes about a quarter of an hour) the dates on the pages are spread over the time it takes.
// The server must be a throwaway one (README.md here): everything is made in it, nothing is removed.
import { Aws } from "./client";
import * as apigateway from "./services/apigateway";
import * as cloudformation from "./services/cloudformation";
import * as cloudwatch from "./services/cloudwatch";
import * as dynamodb from "./services/dynamodb";
import * as ecr from "./services/ecr";
import * as ecs from "./services/ecs";
import * as eventbridge from "./services/eventbridge";
import * as iam from "./services/iam";
import * as kinesis from "./services/kinesis";
import * as kms from "./services/kms";
import * as lambda from "./services/lambda";
import * as logs from "./services/logs";
import * as s3 from "./services/s3";
import * as scheduler from "./services/scheduler";
import * as secretsmanager from "./services/secretsmanager";
import * as ses from "./services/ses";
import * as sns from "./services/sns";
import * as sqs from "./services/sqs";
import * as ssm from "./services/ssm";
import * as stepfunctions from "./services/stepfunctions";
import { xml } from "./client";

const [endpoint, photos, pace = "0"] = process.argv.slice(2);
if (!endpoint || !photos) throw new Error("usage: bun seed.ts <endpoint> <photos folder> [pace in ms]");
Aws.pace = Number(pace);
const account = xml(await new Aws(endpoint, "").query("sts", "GetCallerIdentity"), "Account");
const aws = new Aws(endpoint, account);

// In the order they need each other: roles and keys, the stacks, then what listens to what they made.
const STEPS: [name: string, run: () => Promise<void>][] = [
  ["IAM", () => iam.seed(aws)],
  ["KMS", () => kms.seed(aws)],
  ["Secrets Manager", () => secretsmanager.seed(aws)],
  ["SSM", () => ssm.seed(aws)],
  ["CloudFormation", () => cloudformation.seed(aws)],
  ["DynamoDB", () => dynamodb.seed(aws)],
  ["SQS", () => sqs.seed(aws)],
  ["Lambda", () => lambda.seed(aws)],
  ["SNS", () => sns.seed(aws)],
  ["SQS jobs", () => sqs.fill(aws)],
  ["S3", () => s3.seed(aws, photos)],
  ["Step Functions", () => stepfunctions.seed(aws)],
  ["EventBridge", () => eventbridge.seed(aws)],
  ["Scheduler", () => scheduler.seed(aws)],
  ["Kinesis", () => kinesis.seed(aws)],
  ["CloudWatch", () => cloudwatch.seed(aws)],
  ["Logs", () => logs.seed(aws)],
  ["API Gateway", () => apigateway.seed(aws)],
  ["SES", () => ses.seed(aws, photos)],
  ["ECR", () => ecr.seed(aws)],
  ["ECS", () => ecs.seed(aws)],
];
for (const [name, run] of STEPS) {
  const began = Date.now();
  await run();
  console.log(`${name}: ${Date.now() - began} ms`);
}

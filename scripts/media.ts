// Turns captures into the site's pictures: media.ts FOLDER [PREFIX] reads FOLDER's PNG and JPEG files named below and
// writes public/media/<name>.webp; with PREFIX, only the pictures whose name starts so. A capture that is missing is an error: a page never keeps an old picture by accident.
import { join, resolve } from "node:path";
import sharp from "sharp";

const [from, prefix = ""] = process.argv.slice(2);
if (!from) throw new Error("usage: bun scripts/media.ts FOLDER [PREFIX]");
const out = resolve(import.meta.dir, "../public/media");

// name on the site, capture, width in pixels (twice the widest it is shown)
const pictures: [string, string, number][] = [
  ["map-asleep", "app-before-map-dark.png", 2420],
  ["map-awake", "app-after-map-dark.png", 2420],
  ["map-lines", "app-lines-dark.png", 2420],
  ["tiles", "app-after-tiles-dark.png", 2420],
  ["containers", "app-before-containers-dark.png", 2420],
  ["logs", "app-logs-dark.png", 2420],
  ["palette", "app-palette-dark.png", 2420],
  ["shop", "shop.png", 1640],
  ["order", "up/poster.jpg", 1920],
  ["kafka-home", "kafka-home.png", 2420],
  ["kafka-topics", "kafka-topics.png", 2420],
  ["kafka-messages", "kafka-messages.png", 2420],
  ["kafka-record", "kafka-record.png", 2420],
  ["kafka-groups", "kafka-groups.png", 2420],
  ["kafka-group", "kafka-group.png", 2420],
  ["kafka-live", "kafka-live.png", 2420],
  ["kafka-tail", "kafka-tail.png", 2420],
  ["kafka-schemas", "kafka-schemas.png", 2420],
  ["kafka-schema", "kafka-schema.png", 2420],
  ["kafka-lab", "kafka-lab.png", 2420],
  ["aws-home", "aws-home.png", 2420],
  ["aws-eventbridge-scheduler", "aws-eventbridge-scheduler.png", 2420],
  ["aws-api-gateway", "aws-api-gateway.png", 2420],
  ["aws-sts", "aws-sts.png", 2420],
  ["aws-dynamodb", "aws-dynamodb.png", 2420],
  ["aws-lab", "aws-lab.png", 2420],
  ["aws-cloudwatch-2", "aws-cloudwatch-2.png", 2420],
  ["aws-s3-2", "aws-s3-2.png", 2420],
  ["aws-api-gateway-2", "aws-api-gateway-2.png", 2420],
  ["aws-ecs", "aws-ecs.png", 2420],
  ["aws-cloudformation-2", "aws-cloudformation-2.png", 2420],
  ["aws-resources", "aws-resources.png", 2420],
  ["aws-ecr", "aws-ecr.png", 2420],
  ["aws-live-calls", "aws-live-calls.png", 2420],
  ["aws-cloudformation", "aws-cloudformation.png", 2420],
  ["aws-sqs-2", "aws-sqs-2.png", 2420],
  ["aws-ses-2", "aws-ses-2.png", 2420],
  ["aws-kms", "aws-kms.png", 2420],
  ["aws-api-gateway-v2", "aws-api-gateway-v2.png", 2420],
  ["aws-ssm", "aws-ssm.png", 2420],
  ["aws-eventbridge", "aws-eventbridge.png", 2420],
  ["aws-cloudwatch", "aws-cloudwatch.png", 2420],
  ["aws-sqs", "aws-sqs.png", 2420],
  ["aws-cloudwatch-logs", "aws-cloudwatch-logs.png", 2420],
  ["aws-secrets-manager", "aws-secrets-manager.png", 2420],
  ["aws-live-map", "aws-live-map.png", 2420],
  ["aws-s3", "aws-s3.png", 2420],
  ["aws-iam", "aws-iam.png", 2420],
  ["aws-step-functions", "aws-step-functions.png", 2420],
  ["aws-ses-v2", "aws-ses-v2.png", 2420],
  ["aws-lambda-2", "aws-lambda-2.png", 2420],
  ["aws-ses", "aws-ses.png", 2420],
  ["aws-sns", "aws-sns.png", 2420],
  ["aws-lambda", "aws-lambda.png", 2420],
  ["aws-kinesis", "aws-kinesis.png", 2420],
  ["aws-iam-2", "aws-iam-2.png", 2420],
  ["aws-dynamodb-2", "aws-dynamodb-2.png", 2420],
  ["aws-step-functions-2", "aws-step-functions-2.png", 2420],
  ["aws-dynamodb-streams", "aws-dynamodb-streams.png", 2420],
];
await Promise.all(
  pictures.filter(([name]) => name.startsWith(prefix)).map(async ([name, file, width]) => {
    const { size } = await sharp(join(from, file)).resize({ width, withoutEnlargement: true }).webp({ quality: 86 }).toFile(join(out, `${name}.webp`));
    console.log(name, `${Math.round(size / 1024)} KB`);
  }),
);

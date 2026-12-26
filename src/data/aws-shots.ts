// The pictures of doze-cloud's console: the service each belongs to and what is on it, with a heading (`say`) for each after
// the first. Made by scripts/captures/aws. The WebSocket messages API has no page of its own, so no picture.
export type Pic = { src: string; alt: string; say?: string };
export const shots: Record<string, Pic[]> = {
  "api-gateway": [
    { src: "aws-api-gateway", alt: "The shop’s API as a tree: baskets, orders and products, with the methods each answers" },
    { src: "aws-api-gateway-2", say: "Follow one request from door to function.", alt: "One method, GET /products/{sku}, with its path from the client to the function that answers" },
  ],
  "api-gateway-v2": [{ src: "aws-api-gateway-v2", alt: "The couriers’ HTTP API: seven routes, and the function behind each" }],
  cloudformation: [
    { src: "aws-cloudformation", alt: "A deployed stack and the nine things it made: queues, a topic, a table, a bucket and a function" },
    { src: "aws-cloudformation-2", say: "And the template that made them.", alt: "The same stack’s template" },
  ],
  cloudwatch: [
    { src: "aws-cloudwatch", alt: "A dashboard of the shop’s day: orders and baskets, page times, vans out and five alarms, one of them ringing" },
    { src: "aws-cloudwatch-2", say: "Open the alarm, and see when it started.", alt: "An alarm that went off when a packing job failed, with the moment it crossed the line" },
  ],
  "cloudwatch-logs": [{ src: "aws-cloudwatch-logs", alt: "The order service’s log lines: orders paid, receipts stored, stock running low" }],
  dynamodb: [
    { src: "aws-dynamodb", alt: "The orders table, item by item, with each order’s customer, delivery slot, status and total" },
    { src: "aws-dynamodb-2", say: "The table itself, and how to look things up in it.", alt: "The orders table’s details, with its two indexes and its stream" },
  ],
  "dynamodb-streams": [{ src: "aws-dynamodb-streams", alt: "The orders table’s stream, turned on, keeping the old and the new item for each change" }],
  ecr: [{ src: "aws-ecr", alt: "A repository with five versions of the shop’s web image" }],
  ecs: [{ src: "aws-ecs", alt: "A task definition for the shop’s web server: its image, memory, ports and roles" }],
  eventbridge: [{ src: "aws-eventbridge", alt: "The shop’s event bus: who sends to it, its six rules and where each one leads" }],
  "eventbridge-scheduler": [{ src: "aws-eventbridge-scheduler", alt: "Nine schedules, from the nightly bread order to the weekly newsletter, which is turned off" }],
  iam: [
    { src: "aws-iam", alt: "The policy that lets the shop take orders, as JSON" },
    { src: "aws-iam-2", say: "Everyone with a key, on one page.", alt: "The account’s users, groups, roles and policies, counted" },
  ],
  kinesis: [{ src: "aws-kinesis", alt: "Records in a stream of clicks: searches, page views and things put in baskets" }],
  kms: [{ src: "aws-kms", alt: "The shop’s keys by name, seven in use and last year’s receipts key disabled" }],
  lambda: [
    { src: "aws-lambda", alt: "The function that makes receipts: its code, what starts it and its settings" },
    { src: "aws-lambda-2", say: "How often it ran, and how it went.", alt: "The same function’s runs, average time, errors and throttles" },
  ],
  s3: [
    { src: "aws-s3", alt: "A bucket of product photos, from baby spinach to vine tomatoes" },
    { src: "aws-s3-2", say: "All of the shop’s buckets.", alt: "Seven buckets, for photos, receipts, invoices and backups among others" },
  ],
  "secrets-manager": [{ src: "aws-secrets-manager", alt: "Eight secrets, each with what it’s for; their values aren’t shown" }],
  ses: [
    { src: "aws-ses", alt: "Every email the shop sent, by customer, with an order confirmation open" },
    { src: "aws-ses-2", say: "The email, as the customer would see it.", alt: "An order confirmation with photos of the yoghurt, coffee, avocados and sourdough ordered, and a PDF receipt attached" },
  ],
  "ses-v2": [{ src: "aws-ses-v2", alt: "An email template beside a preview of it, filled in for one order" }],
  sns: [{ src: "aws-sns", alt: "The order topic and its subscribers: two queues, a function, and an email address that is stored but never written to" }],
  sqs: [
    { src: "aws-sqs-2", alt: "The shop’s fourteen queues, with how many messages wait in each and one in the queue for failures" },
    { src: "aws-sqs", say: "Open one, and read what’s waiting.", alt: "Nine messages waiting in the packing queue" },
  ],
  ssm: [{ src: "aws-ssm", alt: "The shop’s settings by path, one of them encrypted" }],
  "step-functions": [
    { src: "aws-step-functions", alt: "One order’s run, drawn: stock reserved, payment taken, a cold pack added, bags packed and sent out" },
    { src: "aws-step-functions-2", say: "Every order that went through it.", alt: "The workflow’s runs, three of them still going" },
  ],
  sts: [{ src: "aws-sts", alt: "Switching to the fulfilment role, beside the call it will make" }],
};

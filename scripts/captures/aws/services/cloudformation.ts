// CloudFormation: four stacks that make most of the shop's queues, topics, tables and buckets. market-orders is updated once, so it
// has a history, and a change set waits on it.
import { type Aws, sleep, until, xml } from "../client";
import type { Shot } from "../shot";
import { RECEIPT_PDF } from "./lambda-code";

const indent = (text: string, by: number) => text.trimEnd().split("\n").map((l) => (l ? " ".repeat(by) + l : l)).join("\n");

const ORDERS = (withRefunds: boolean) => `AWSTemplateFormatVersion: "2010-09-09"
Description: Orders, from the till to the packing bench
Parameters:
  Stage: { Type: String, Default: live }
  PackingAttempts: { Type: Number, Default: 5 }
  PackingVisibility: { Type: Number, Default: ${withRefunds ? 300 : 120} }
Resources:
  OrderEvents:
    Type: AWS::SNS::Topic
    Properties: { TopicName: order-events, DisplayName: Market orders }
  PackingDlq:
    Type: AWS::SQS::Queue
    Properties: { QueueName: packing-dlq, MessageRetentionPeriod: 1209600 }
  Packing:
    Type: AWS::SQS::Queue
    Properties:
      QueueName: packing
      VisibilityTimeout: !Ref PackingVisibility
      RedrivePolicy: { deadLetterTargetArn: !GetAtt PackingDlq.Arn, maxReceiveCount: !Ref PackingAttempts }
${withRefunds ? `  Refunds:
    Type: AWS::SQS::Queue
    Properties: { QueueName: refunds, VisibilityTimeout: 60 }
` : ""}  Orders:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: orders
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions:
        - { AttributeName: orderId, AttributeType: S }
        - { AttributeName: customer, AttributeType: S }
        - { AttributeName: status, AttributeType: S }
        - { AttributeName: placedAt, AttributeType: S }
      KeySchema: [{ AttributeName: orderId, KeyType: HASH }]
      GlobalSecondaryIndexes:
        - IndexName: by-customer
          KeySchema: [{ AttributeName: customer, KeyType: HASH }, { AttributeName: placedAt, KeyType: RANGE }]
          Projection: { ProjectionType: ALL }
        - IndexName: by-status
          KeySchema: [{ AttributeName: status, KeyType: HASH }, { AttributeName: placedAt, KeyType: RANGE }]
          Projection: { ProjectionType: INCLUDE, NonKeyAttributes: [total, slot] }
      StreamSpecification: { StreamViewType: NEW_AND_OLD_IMAGES }
  Receipts:
    Type: AWS::S3::Bucket
    DeletionPolicy: Retain
    Properties:
      BucketName: market-receipts
      VersioningConfiguration: { Status: Enabled }
  ReceiptPdf:
    Type: AWS::Lambda::Function
    Properties:
      FunctionName: receipt-pdf
      Description: Turns a paid order into a PDF receipt
      Runtime: python3.13
      Handler: index.handler
      MemorySize: 512
      Timeout: 30
      Role: !Sub arn:aws:iam::\${AWS::AccountId}:role/market-functions
      Environment: { Variables: { BUCKET: !Ref Receipts, CURRENCY: GBP, LOCALE: en-GB } }
      Code:
        ZipFile: |
${indent(RECEIPT_PDF, 10)}
  ReceiptOnOrder:
    Type: AWS::SNS::Subscription
    Properties:
      TopicArn: !Ref OrderEvents
      Protocol: lambda
      Endpoint: !GetAtt ReceiptPdf.Arn
      FilterPolicy: { event: [order.paid] }
  AllowTopic:
    Type: AWS::Lambda::Permission
    Properties:
      FunctionName: !Ref ReceiptPdf
      Action: lambda:InvokeFunction
      Principal: sns.amazonaws.com
      SourceArn: !Ref OrderEvents
Outputs:
  OrderEventsArn:
    Description: Topic that announces every paid order
    Value: !Ref OrderEvents
    Export: { Name: market-order-events }
  PackingUrl:
    Description: Queue the packing bench reads
    Value: !Ref Packing
  OrdersTable:
    Description: Every order since the shop opened
    Value: !Ref Orders
    Export: { Name: market-orders-table }
`;

const CATALOGUE = `AWSTemplateFormatVersion: "2010-09-09"
Description: Products, their stock and their photos
Resources:
  Products:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: products
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions: [{ AttributeName: sku, AttributeType: S }, { AttributeName: aisle, AttributeType: S }]
      KeySchema: [{ AttributeName: sku, KeyType: HASH }]
      GlobalSecondaryIndexes:
        - IndexName: by-aisle
          KeySchema: [{ AttributeName: aisle, KeyType: HASH }]
          Projection: { ProjectionType: ALL }
  Stock:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: stock
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions: [{ AttributeName: sku, AttributeType: S }]
      KeySchema: [{ AttributeName: sku, KeyType: HASH }]
  ProductPhotos:
    Type: AWS::S3::Bucket
    Properties: { BucketName: market-product-photos }
  StockAlerts:
    Type: AWS::SNS::Topic
    Properties: { TopicName: stock-alerts, DisplayName: Market stock }
  StockUpdates:
    Type: AWS::SQS::Queue
    Properties: { QueueName: stock-updates }
`;

const DELIVERY = `AWSTemplateFormatVersion: "2010-09-09"
Description: Slots, vans and where each delivery is
Resources:
  Deliveries:
    Type: AWS::SQS::Queue
    Properties: { QueueName: deliveries, VisibilityTimeout: 900 }
  Routes:
    Type: AWS::SQS::Queue
    Properties: { QueueName: delivery-routes.fifo, FifoQueue: true, ContentBasedDeduplication: true }
  DeliveryUpdates:
    Type: AWS::SNS::Topic
    Properties: { TopicName: delivery-updates, DisplayName: Market deliveries }
  DeliverySlots:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: delivery-slots
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions: [{ AttributeName: day, AttributeType: S }, { AttributeName: slot, AttributeType: S }]
      KeySchema: [{ AttributeName: day, KeyType: HASH }, { AttributeName: slot, KeyType: RANGE }]
`;

const WEB = `AWSTemplateFormatVersion: "2010-09-09"
Description: Baskets, sessions and the files the web shop serves
Resources:
  Baskets:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: baskets
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions: [{ AttributeName: basketId, AttributeType: S }]
      KeySchema: [{ AttributeName: basketId, KeyType: HASH }]
      TimeToLiveSpecification: { AttributeName: expiresAt, Enabled: true }
  Sessions:
    Type: AWS::DynamoDB::Table
    Properties:
      TableName: sessions
      BillingMode: PAY_PER_REQUEST
      AttributeDefinitions: [{ AttributeName: sessionId, AttributeType: S }]
      KeySchema: [{ AttributeName: sessionId, KeyType: HASH }]
      TimeToLiveSpecification: { AttributeName: expiresAt, Enabled: true }
  WebAssets:
    Type: AWS::S3::Bucket
    Properties: { BucketName: market-web-assets }
  EmailsOut:
    Type: AWS::SQS::Queue
    Properties: { QueueName: emails }
`;

const status = async (aws: Aws, stack: string) => xml(await aws.query("cloudformation", "DescribeStacks", { StackName: stack }), "StackStatus");

async function run(aws: Aws, action: "CreateStack" | "UpdateStack", name: string, template: string, more: Record<string, string> = {}): Promise<void> {
  await aws.query("cloudformation", action, { StackName: name, TemplateBody: template, "Capabilities.member.1": "CAPABILITY_IAM", ...more });
  const end = await until(`${name} settling`, async () => {
    const s = await status(aws, name);
    return s && !s.endsWith("_IN_PROGRESS") && s;
  });
  if (!/^(CREATE|UPDATE)_COMPLETE$/.test(end)) throw new Error(`${name} ended as ${end}`);
}

const TAGS = { "Tags.member.1.Key": "app", "Tags.member.1.Value": "market", "Tags.member.2.Key": "stage", "Tags.member.2.Value": "live" };

export async function seed(aws: Aws): Promise<void> {
  await run(aws, "CreateStack", "market-web", WEB, TAGS);
  await run(aws, "CreateStack", "market-catalogue", CATALOGUE, TAGS);
  await run(aws, "CreateStack", "market-delivery", DELIVERY, TAGS);
  await run(aws, "CreateStack", "market-orders", ORDERS(false), TAGS);
  await sleep(1000);
  await run(aws, "UpdateStack", "market-orders", ORDERS(true), TAGS);
}

export const shots: Shot[] = [
  { file: "aws-cloudformation", path: "/resources/cloudformation/stacks/market-orders?tab=resources" },
  { file: "aws-cloudformation-2", path: "/resources/cloudformation/stacks/market-orders?tab=template" },
];

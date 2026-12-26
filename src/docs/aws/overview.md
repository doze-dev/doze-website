---
title: Overview
lead: doze can answer the AWS APIs on your computer. Your code uses the AWS library it always used, and S3, SQS, Lambda and the rest are there, with no account and no bill.
---

Many programs are written against AWS. They keep files in S3, put jobs in an SQS queue, read a table in DynamoDB. To run such a program on a laptop, you need either a real AWS account, or something that answers like one.

doze-cloud is that something. It's one program that listens on one address and speaks the same protocol as AWS. You tell the AWS library to go there, with one variable, and change nothing in your code:

```sh
$ export AWS_ENDPOINT_URL=http://127.0.0.1:4566
$ aws s3 mb s3://receipts
make_bucket: receipts
$ echo "2 x oat milk" > receipt.txt
$ aws s3 cp receipt.txt s3://receipts/2026/A-1041.txt
upload: ./receipt.txt to s3://receipts/2026/A-1041.txt
$ aws s3 ls s3://receipts/2026/
2026-12-26 03:12:08         13 A-1041.txt
```

It really does the work. A message in a queue is delivered and comes back if it isn't deleted. A Lambda function runs. A bucket that should tell a queue about new files tells it. What you put in is still there tomorrow.

## Two ways to use it

| You have | What you write | What you get |
|---|---|---|
| **doze** | a `module aws` block in `doze.hcl` | The APIs and the console, with your buckets and queues made for you. It sleeps when nobody uses it. |
| **Only doze-cloud** | `doze-aws` | The same program, started by hand. You build it from source. |

[In a project](/docs/aws/in-a-project/) covers the first, [Use it without doze](/docs/aws/alone/) the second. The pages after those are for both.

```hcl
stack = "market"

module aws "aws" {
  bucket "receipts" {}

  queue "pick-lists" {
    dlq          = "auto"
    max_receives = 5
  }
}

app "fulfilment" {
  run = "node worker.js"

  env = {
    AWS_ENDPOINT_URL      = module.aws.url
    AWS_REGION            = module.aws.region
    AWS_ACCESS_KEY_ID     = "test"
    AWS_SECRET_ACCESS_KEY = "test"
  }
}
```

## What's in it

```text
  your code, the aws command, Terraform, the CDK
                      │
                      ▼  one address
  ┌──────────────── doze-cloud ─────────────────┐
  │  S3     DynamoDB   SQS    SNS   EventBridge │
  │  Lambda   API Gateway   Step Functions      │
  │  ECS  ECR   SES   Kinesis   IAM  STS  KMS   │
  │  Secrets Manager   SSM   CloudWatch         │
  │  CloudFormation                             │
  └─────────────────────────────────────────────┘
        │                         │
        ▼                         ▼
   a folder of data        a console in your browser
```

| For | Services | Read |
|---|---|---|
| Files and records | S3, DynamoDB and its streams, Secrets Manager, Parameter Store | [Files and tables](/docs/aws/storage/) |
| Passing work on | SQS, SNS, EventBridge, EventBridge Scheduler, Kinesis | [Queues, topics and events](/docs/aws/messaging/) |
| Running code | Lambda, API Gateway, Step Functions | [Functions, APIs and workflows](/docs/aws/functions/) |
| Containers | ECS, ECR | [ECS and ECR](/docs/aws/ecs-ecr/) |
| Mail | SES, both versions of its API | [Email](/docs/aws/email/) |
| Who may do what | IAM, STS, KMS | [Permissions](/docs/aws/permissions/) |
| Making things from a template | CloudFormation, with SAM and the CDK | [CloudFormation, SAM and the CDK](/docs/aws/cloudformation/) |
| Seeing what happened | CloudWatch and CloudWatch Logs | The console, and [where a function's logs go](/docs/aws/functions/#logs) |

And two things AWS doesn't have. **The console** shows every call your program makes, as it makes it, and lets you look into a queue without taking the messages. **[The Lab](/docs/aws/the-lab/)** makes a service slow or makes it fail, so you see how your code copes.

![The console's map of live calls: the shop's programs on one side, the services they call on the other](/media/aws-live-map-still.webp)

## How close it is to AWS

Close enough that the libraries can't tell, and checked rather than hoped. The same calls were made to a real AWS account and written down, and doze-cloud's answers are compared with those: status, error code, message and shape. [AWS coverage](/cloud/aws/) shows the result for each service, and lists every operation.

A call falls into one of these:

| | What happens |
|---|---|
| **Built** | It works |
| **Accepted, not active** | The answer is 200, what you sent is kept and can be read back, and nothing acts on it. Deploy tools set many such things, and would stop at a refusal. The answer has the header `X-Doze-Held`, and the log a warning. |
| **Refused** | The answer is 501 and says which operation it was. That's for calls whose answer your code would act on, where an empty one would mislead. |
| **A service that isn't here** | 501, `NotImplemented`. RDS, Cognito, EC2 and many others aren't here. For a database, use [a container](/docs/guides/databases/). |

## What it isn't

- **It isn't for production.** It's one program with one copy of your data, for one developer.
- **It has one account**, `000000000000`, and every region. Regions are kept apart, as on AWS.
- **Mail, text messages and push aren't sent.** Mail is kept, for you to read. A real copy goes out only if you [set that up](/docs/aws/email/#a-real-copy-in-a-real-mailbox).
- **Missing permissions don't stop you, at first.** They're written in a log. [Permissions](/docs/aws/permissions/) says exactly which are noticed. Before a release, try the real thing.
- **Some calls do leave your computer**, because you asked: an SNS subscription to a web address, an EventBridge API destination, an API Gateway integration with an outside URL.

## Where to go next

- [In a project](/docs/aws/in-a-project/), or [Use it without doze](/docs/aws/alone/)
- [Connect a client](/docs/aws/connect/): the lines for your language, the `aws` command and Terraform
- [In your tests](/docs/aws/tests/)

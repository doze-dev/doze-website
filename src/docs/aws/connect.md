---
title: Connect a client
lead: The AWS library, the aws command or Terraform. One variable sends any of them to your computer.
---

All current AWS tools read a variable called `AWS_ENDPOINT_URL`. When it's set, they send every call there and not to AWS. So your code needs nothing:

```js
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";

const sqs = new SQSClient({});
await sqs.send(
  new SendMessageCommand({
    QueueUrl: process.env.PICK_LISTS_URL,
    MessageBody: JSON.stringify({ order: "A-1041" }),
  }),
);
```

In production the variable isn't there, and the same lines talk to AWS.

| Where you are | The address | The variables |
|---|---|---|
| In a doze project | `module.aws.url`, such as `http://aws.market.doze:4566` | [In the program's `env`](/docs/aws/in-a-project/#the-variables). In a terminal, `eval "$(doze env aws)"`. |
| By hand | `http://127.0.0.1:4566` | `eval "$(doze-cloud aws env)"` |

Commands in these pages that need an address show `http://127.0.0.1:4566`. In a project, use the project's in its place, such as `http://aws.market.doze:4566`. What doze-cloud gives you, such as a queue's URL or a link to a file, starts with the address you called it at, so it works where you are.

The region matters: each has its own queues and tables, so use the same one everywhere. The keys don't, `test` and `test` are fine, but there have to be some.

> Check where you are before you delete anything: `echo $AWS_ENDPOINT_URL`. If it prints nothing, the next command goes to real AWS.

The console shows these lines too, with your address already filled in, under **Connect**.

## S3 and path style

There are two ways to write the address of a bucket:

```text
 http://receipts.aws.market.doze:4566/A-1041.txt   bucket in the name
 http://aws.market.doze:4566/receipts/A-1041.txt   bucket in the path
```

Libraries prefer the first. It works at your project's name and at `localhost`. At a bare number, `127.0.0.1`, there's no name to put a bucket in front of, and most libraries use the second by themselves.

The second, called **path style**, works everywhere: also from a container that calls your computer `host.docker.internal`, or through an address of your own. It's a setting of the S3 client:

| | |
|---|---|
| JavaScript | `new S3Client({ forcePathStyle: true })` |
| Go | `s3.NewFromConfig(cfg, func(o *s3.Options) { o.UsePathStyle = true })` |
| Java | `S3Client.builder().forcePathStyle(true)` |
| Rust | `aws_sdk_s3::config::Builder::from(&config).force_path_style(true)` |
| Python, the `aws` command | Nothing to do |
| Terraform | `s3_use_path_style = true` in the provider |

> If S3 answers `InvalidRequest` and says that a request doesn't name its bucket in the path, this setting is what's missing.

Path style works with real AWS as well. If you'd rather not have it in production, switch it on when `AWS_ENDPOINT_URL` is set.

## JavaScript and TypeScript

```js
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  forcePathStyle: Boolean(process.env.AWS_ENDPOINT_URL),
});

await s3.send(
  new PutObjectCommand({
    Bucket: "receipts",
    Key: "2026/A-1041.txt",
    Body: "2 x oat milk",
  }),
);
```

That's version 3 of the library, `@aws-sdk/client-…`.

## Python

```python
import boto3

s3 = boto3.client("s3")
s3.put_object(
    Bucket="receipts",
    Key="2026/A-1041.txt",
    Body=b"2 x oat milk",
)
```

## Go

```go
cfg, err := config.LoadDefaultConfig(ctx)
if err != nil {
	return err
}
client := s3.NewFromConfig(cfg, func(o *s3.Options) {
	o.UsePathStyle = os.Getenv("AWS_ENDPOINT_URL") != ""
})
out, err := client.ListObjectsV2(ctx, &s3.ListObjectsV2Input{
	Bucket: aws.String("receipts"),
})
```

## Java

```java
S3Client s3 = S3Client.builder()
    .forcePathStyle(System.getenv("AWS_ENDPOINT_URL") != null)
    .build();
```

## Rust

```rust
let config =
    aws_config::load_defaults(BehaviorVersion::latest()).await;
let s3 = aws_sdk_s3::Client::from_conf(
    aws_sdk_s3::config::Builder::from(&config)
        .force_path_style(true)
        .build(),
);
```

## An older library

A library too old to know the variable has to be told in code. The setting is called `endpoint`, `endpoint_url`, `BaseEndpoint` or `endpointOverride`, and takes the same address:

```python
sqs = boto3.client(
    "sqs",
    endpoint_url="http://127.0.0.1:4566",
    region_name="us-east-1",
    aws_access_key_id="test",
    aws_secret_access_key="test",
)
```

## The aws command

[Install it from AWS](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html), set the variables, and use it as always.

```sh
$ aws sts get-caller-identity --query Arn --output text
arn:aws:iam::000000000000:root
```

An account number of twelve zeros means you're here.

If you'd rather not set variables, make a profile in `~/.aws/config`. Then nothing goes here by accident either:

```ini
[profile local]
region = us-east-1
endpoint_url = http://127.0.0.1:4566
aws_access_key_id = test
aws_secret_access_key = test
```

```sh
$ aws --profile local s3 ls
```

## Terraform

The provider reads the same variables. The region and path style go in the file:

```tf
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region            = "us-east-1"
  s3_use_path_style = true
}

resource "aws_s3_bucket" "labels" {
  bucket = "labels"
}

resource "aws_dynamodb_table" "riders" {
  name         = "riders"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "rider"

  attribute {
    name = "rider"
    type = "S"
  }
}
```

```sh
$ eval "$(doze-cloud aws env)"
$ export AWS_ENDPOINT_URL=http://localhost:4566
$ terraform init && terraform apply
```

- **Use a name in the address, not a number.** Newer providers of version 6 put the account's number in front of the address when they make a bucket, and nothing can stand in front of `127.0.0.1`. You'd see `lookup 000000000000.127.0.0.1: no such host`. That's what the second line is for. In a project the address is a name already, and `doze env` is all you need.
- **Don't list services in an `endpoints` block.** Any service you forget there goes to real AWS. The variable covers them all.
- **Queues take half a minute.** The provider waits that long by itself after making or changing one, wherever it runs.
- **Keep the state apart.** This is another "account" than your real one, so use a separate state file or workspace.

For the CDK and SAM, see [CloudFormation, SAM and the CDK](/docs/aws/cloudformation/).

## Only one service

To send a single service here and leave the others on AWS, use its own variable, such as `AWS_ENDPOINT_URL_SQS`. It also works the other way round, with `AWS_ENDPOINT_URL` for all and one exception.

The keys are shared, though. With real keys set, the calls that come here carry them. They aren't checked or kept, but it's not a habit to start.

## If it doesn't work

| What you see | Why |
|---|---|
| `Could not connect to the endpoint URL` | Nothing listens there. Is the project up, or `doze-cloud aws` running? |
| `Unable to locate credentials` | The two key variables are missing. Any value will do. |
| `You must specify a region` | `AWS_REGION` is missing. Older tools read `AWS_DEFAULT_REGION`. |
| `InvalidClientTokenId`, `ExpiredToken` | You reached real AWS. `AWS_ENDPOINT_URL` isn't set where the program runs. |
| `NoSuchBucket`, or an empty list, for something you just made | Another region |
| `InvalidRequest`, about a bucket in the path | [Path style](#s3-and-path-style) |
| `NotImplemented` | That service or call [isn't built](/cloud/aws/) |
| An unknown host that starts with `sync-` | The two Step Functions calls that wait. See [Workflows](/docs/aws/functions/#start-one-and-wait-for-it). |

The console's **Live** page settles most questions. If your program's call isn't there, it went somewhere else.

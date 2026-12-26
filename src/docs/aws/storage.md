---
title: Files and tables
lead: S3 for files, DynamoDB for records, and two small stores for secrets and settings. What works, and where you'd notice it isn't AWS.
---

The commands here assume the `aws` command [points here](/docs/aws/connect/).

## S3

```sh
$ aws s3 mb s3://product-photos
make_bucket: product-photos
$ aws s3 cp oat-milk.jpg s3://product-photos/
upload: ./oat-milk.jpg to s3://product-photos/oat-milk.jpg
```

In a doze project, [declare the bucket](/registry/doze/aws/bucket/) and it's there from the start.

Buckets behave as on AWS: versions, uploads in parts, tags, object lock, CORS, bucket policies, lifecycle rules, notifications. There's one kind of storage on the disk, so a rule that moves old files to a cheaper class is kept and does nothing. S3 Select isn't there.

### Look at a file in the browser

An object has a plain address:

```text
http://127.0.0.1:4566/product-photos/oat-milk.jpg
```

Unlike on AWS, that opens even if you never made the bucket public, because a missing permission is [only noted](/docs/aws/permissions/). To give somebody a file properly, sign the address:

```sh
$ aws s3 presign s3://product-photos/oat-milk.jpg --expires-in 600
```

It expires as you said. It contains the address you made it with, so a page in a browser and a phone on your network may need different ones.

### Tell something about new files

A bucket can put a message in a queue for each file that arrives. In a project:

```hcl
stack = "market"

module aws "aws" {
  queue "new-photos" {}

  bucket "product-photos" {
    notify {
      events = ["s3:ObjectCreated:*"]
      suffix = ".jpg"
      queue  = "new-photos"
    }
  }
}
```

It can also go to a topic or a function. As on AWS, the queue gets one test message when you set this up, and your code should ignore it:

```text
{"Service":"Amazon S3","Event":"s3:TestEvent", …
{"Records":[{"eventName":"ObjectCreated:Put","s3":{"bucket": …
```

### A website from a bucket

```sh
$ aws s3 website s3://receipts --index-document index.html
$ curl http://127.0.0.1:4566/_aws/s3-website/receipts/
```

`http://receipts.s3-website.localhost:4566/` is the same, for pages that need to be at the root of an address.

### Delete old files, without waiting

Lifecycle rules are applied from time to time, by age in days. To see now what a rule does:

```sh
$ curl -X POST http://127.0.0.1:4566/_aws/s3/lifecycle/us-east-1
{"Actions":0,"Armed":false}
```

`Actions` is how many objects it dealt with. `Armed` says whether any rule is waiting for its time.

Bringing a file back from the archive is done at once. If your code should see the wait, start `doze-cloud aws` with `DOZE_S3_RESTORE_SECONDS=30`.

## DynamoDB

```sh
$ aws dynamodb create-table --table-name baskets \
    --attribute-definitions AttributeName=customer,AttributeType=S \
        AttributeName=product,AttributeType=S \
    --key-schema AttributeName=customer,KeyType=HASH \
        AttributeName=product,KeyType=RANGE \
    --billing-mode PAY_PER_REQUEST
$ aws dynamodb put-item --table-name baskets --item \
    '{"customer":{"S":"asha"},"product":{"S":"oat-milk"}}'
$ aws dynamodb query --table-name baskets \
    --key-condition-expression 'customer = :c' \
    --expression-attribute-values '{":c":{"S":"asha"}}' \
    --query 'Items[].product.S'
[
    "chickpeas",
    "oat-milk"
]
```

In a project the same table is two lines:

```hcl
stack = "market"

module aws "aws" {
  table "baskets" {
    key = "customer:S product:S"
    ttl = "expires"

    gsi "by-product" {
      key = "product:S customer:S"
    }
  }
}
```

`"customer:S product:S"` is the key: first the part that decides where the item lives, then the part it's sorted by. `S` is text, `N` a number, `B` bytes.

Indexes, conditions, transactions, batches, PartiQL, items that expire, streams, backups and exports work. A few things differ:

| | On AWS | Here |
|---|---|---|
| A new table | Ready after some seconds | Ready at once. Code that forgets to wait works here and fails there. |
| A table's stream | Several shards | One |
| Going back in time | Up to 35 days | One day |
| Copies in other regions | Data is copied | Kept as a setting, nothing is copied |
| Capacity you paid for | Too many calls are throttled | Never throttled |

Two of those are worth testing for. `doze-cloud aws --dynamodb-create-ms 5000` makes a new table take five seconds, and there's the same for changes and deletes. [The Lab](/docs/aws/the-lab/) throttles a table whenever you want.

**Items that expire** are gone here as soon as their time is up. AWS takes longer, up to a few days, and returns them until then. So your code must look at the time itself, and this is one mistake you won't notice here.

**Streams** can start a function: [What can start a function](/docs/aws/functions/#what-can-start-a-function).

![A DynamoDB table in the console, item by item](/media/aws-dynamodb.webp)

## Secrets and settings

Secrets Manager keeps things like passwords, Parameter Store keeps settings under a path:

```sh
$ aws secretsmanager get-secret-value --secret-id shop/payments \
    --query SecretString --output text
{"key":"sk_test_1"}
$ aws ssm get-parameters-by-path --path /shop \
    --query 'Parameters[].[Name,Value]' --output text
/shop/currency	INR
```

```hcl
stack = "market"

module aws "aws" {
  secret "shop/payments" {
    value = "{\"key\": \"sk_test_1\"}"
  }

  parameter "/shop/currency" {
    value = "INR"
  }
}
```

The file goes into git, so put only values in it that are worth nothing. A real one can come from your environment: `value = env("PAYMENTS_KEY", "sk_test_1")`. [Settings and secrets](/docs/guides/env-and-secrets/) has more on that.

If you change the value in the file, the next start writes it, and what somebody typed in the console is gone.

A parameter of type `SecureString` can't be declared; make it with the `aws` command. Of Systems Manager only parameters and documents are here. The parts that look after servers aren't, as there are no servers.

## Where it's kept

Everything is in one folder on your disk, and an answer is given only after the change is written. `doze reset aws` starts over in a project, and `doze-cloud aws data reset` when you run it by hand. To see what takes the space, look at the console's **Settings**, or `doze-cloud aws data`: [The data](/docs/aws/alone/#the-data).

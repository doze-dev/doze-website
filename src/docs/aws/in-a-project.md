---
title: In a project
lead: Add one block to doze.hcl, list your buckets and queues in it, and hand its address to your code. They're there before your code starts.
---

## Add it

```sh
$ doze add aws
```

That adds a small block to the file. This is a fuller one, for a shop:

```hcl
stack = "market"

module aws "aws" {
  bucket "product-images" {}

  bucket "receipts" {
    versioning = true
  }

  queue "pick-lists" {
    dlq          = "auto"
    max_receives = 5
  }

  table "baskets" {
    key = "customer:S product:S"
    ttl = "expires"
  }
}

app "fulfilment" {
  run = "bun src/index.ts"
  dir = "services/fulfilment"

  env = {
    AWS_ENDPOINT_URL      = module.aws.url
    AWS_REGION            = module.aws.region
    AWS_ACCESS_KEY_ID     = "test"
    AWS_SECRET_ACCESS_KEY = "test"
    RECEIPTS_BUCKET       = "receipts"
    PICK_LISTS_QUEUE      = "pick-lists"
  }
}
```

Then `doze up`. The first time, doze downloads the module, checks its signature and writes the exact release to `doze.lock`.

`module aws` says which module; the name after it is yours. `module.aws.url` is its address, here `http://aws.market.doze:4566`. Mentioning it also tells doze that it has to run before `fulfilment` does.

`doze init` writes this block by itself when it finds an AWS library in a project, or an image in your compose file that this can stand in for.

## The four variables

| Variable | Why |
|---|---|
| `AWS_ENDPOINT_URL` | Every AWS library reads it. This is what sends your calls here and not to AWS. |
| `AWS_REGION` | The libraries refuse to start without a region |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | The libraries want some, and any will do |

> Write the keys in the block. A program without them looks for others, and may find your real ones in `~/.aws`. It would still talk to this computer, but anything it called at another address would be real.

If several programs need the four, keep the fixed ones in one place. `env_of` gives the address:

```hcl
stack = "market"

module aws "aws" {
  bucket "receipts" {}
}

locals {
  aws = {
    AWS_REGION            = "us-east-1"
    AWS_ACCESS_KEY_ID     = "test"
    AWS_SECRET_ACCESS_KEY = "test"
  }
}

app "orders" {
  run  = "bun src/index.ts"
  port = 8003
  env  = merge(env_of(module.aws), local.aws)
}

app "fulfilment" {
  run = "bun src/worker.ts"
  env = merge(env_of(module.aws), local.aws, {
    PICK_LISTS_QUEUE = "pick-lists"
  })
}
```

S3 needs one line in your code as well, in some languages: [Path style](/docs/aws/connect/#s3-and-path-style).

In your terminal, `doze env` prints the variables:

```sh
$ eval "$(doze env aws)"
$ aws s3 ls
```

## What you can declare

| Block | Makes |
|---|---|
| [`bucket`](/registry/doze/aws/bucket/) | An S3 bucket, and what it should tell about new files |
| [`queue`](/registry/doze/aws/queue/) | An SQS queue. `dlq = "auto"` makes a second one for messages that keep failing |
| [`topic`](/registry/doze/aws/topic/) | An SNS topic and who listens to it |
| [`table`](/registry/doze/aws/table/) | A DynamoDB table with its indexes |
| [`rule`](/registry/doze/aws/rule/) | An EventBridge rule: a pattern or a schedule, and where it leads |
| [`state_machine`](/registry/doze/aws/state_machine/) | A Step Functions workflow |
| [`secret`](/registry/doze/aws/secret/), [`parameter`](/registry/doze/aws/parameter/), [`key`](/registry/doze/aws/key/) | A secret, a setting, an encryption key |

Two more blocks are settings and not things: [`ses`](/registry/doze/aws/ses/) for mail, and [`containers`](/registry/doze/aws/containers/) to choose another container engine. [The module's page](/registry/doze/aws/) has every argument.

> There's a `function` block too, for Lambda, and it doesn't work in the current release: the start fails and says `NoSuchBucket`. Make functions [with a tool or a task](/docs/aws/functions/#in-a-doze-project) for now.

You needn't declare everything here. If your project already has a template for SAM or the CDK, or Terraform files, use those, and let the block be empty: `module aws "aws" {}`. What fits best in `doze.hcl` is the handful of things that must exist before your code starts.

A mistake is found before anything runs. This queue has a letter missing:

```sh
$ doze lint
error[DZ0301]: Unsupported argument
  --> doze.hcl:4:5
   |
 4 |     fif = true
   |     ^^^ did you mean "fifo"?
```

doze also refuses a rule that leads to a queue you didn't declare, a bucket name S3 wouldn't take, and a table key it can't read.

## What happens at each start

doze compares the block with what's there and makes the difference. Behind it is a CloudFormation stack called `doze`, which you can see in the console.

| In the file | What happens |
|---|---|
| Something new | It's made |
| Something changed | It's changed |
| Something you took out | Nothing. It stays, with its data. |
| Something AWS wouldn't accept | Nothing is changed at all, and the start fails with the reason |

After adding a queue, run `doze up` again. To delete something you took out of the file, use the console or the `aws` command.

> If the start stops because something already exists, it was made by hand under that name before you declared it. Delete it, or take it out of the file. Rules and workflows are always refused in that case. Buckets, queues, tables and the others are taken over instead in releases of the module after 0.3.15.

## Sleeping

The module sleeps when nobody has a connection to it, and the next call wakes it. Your data is on the disk and is all there. Asleep, though, it does nothing by itself:

- A **schedule** doesn't fire while it sleeps, and what it missed isn't made up for.
- A **workflow** that was waiting goes on when it wakes.
- A message whose time was up becomes visible again at the next start.

A program that reads a queue holds it awake, since it asks all the time. If yours has schedules that must fire with nothing else running, keep the module up:

```hcl
module aws "aws" {
  sleep = "never"

  queue "stock-counts" {}

  rule "nightly-stock" {
    schedule = "cron(0 2 * * ? *)"
    targets  = ["queue:stock-counts"]
  }
}
```

And a **worker** that takes jobs from a queue mustn't sleep itself. Nobody connects to it, so nothing would wake it. Leave out its `port`, or write `sleep = "never"`: [Programs that wait for work](/docs/idea/sleep/#programs-that-wait-for-work).

## Look inside

```sh
$ doze open --console aws
```

The console opens in your browser. **Resources** has your buckets, queues, tables and the rest, and you can change them there. **Live** shows each call as it's made, and why one was refused.

![The console's front page for the shop](/media/aws-home.webp)

The doze app shows the most used parts too, and looking there doesn't wake anything. In a terminal, `doze connect aws` opens the `aws` command at the right address, if you have it installed. `doze logs aws` has what doze-cloud wrote.

## From a container

A container of the project uses the same address, `module.aws.url`. On Linux, a container can't reach other blocks of the project yet; [Networking](/docs/containers/networking/#containers-in-a-doze-project) says more.

If you turned names off, two blocks can't have the same port. Give the module another one with `port`, and everything that reads `module.aws.url` follows.

## Start over

```sh
$ doze reset aws
```

That deletes every bucket, queue, table and function, with all that's in them. It asks first. What the file declares is made again at the next start.

To empty one queue or one bucket, use the console, or the addresses made for scripts: [Empty things between tests](/docs/aws/tests/#empty-things-between-tests).

## What the block can't set

`doze.hcl` has the region, the mail settings, the container engine, and the things above. The other options of doze-cloud, such as how strict permissions are, or how long logs are kept, can't be set from it today. [Every setting](/docs/aws/settings/) marks which is which. If you need one of those, [run doze-cloud by itself](/docs/aws/alone/) and give your programs its address.

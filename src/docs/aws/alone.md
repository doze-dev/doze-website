---
title: Use it without doze
lead: doze-cloud is one program. Build it, start it, and point the AWS tools at it.
---

If you have doze, use [a block in your project](/docs/aws/in-a-project/) instead. This page is for running it by hand.

## Build it

There's nothing to download yet. You need [Rust](https://rustup.rs) and git:

```sh
$ git clone https://github.com/doze-dev/doze-cloud
$ cd doze-cloud
$ cargo build --release -p doze-aws
```

The first build takes a while. The result is one file, `target/release/doze-aws`. Copy it to a folder on your `PATH`. The project is called doze-cloud and the command `doze-aws`.

## Start it

```sh
$ doze-aws

  doze-cloud is up

    endpoint   http://127.0.0.1:4566
    console    http://127.0.0.1:4567
    serving    21 services in us-east-1, account 000000000000
    data       ./doze-aws-data
```

It listens for this computer only. Everything it keeps is in `doze-aws-data`, in the folder you started it from. Ctrl-C stops it, and the next start in that folder goes on where you were.

In another terminal, point the AWS tools at it:

```sh
$ eval "$(doze-aws env)"
$ aws sqs create-queue --queue-name pick-lists
{
    "QueueUrl": "http://127.0.0.1:4566/000000000000/pick-lists"
}
```

`doze-aws env` prints five variables:

```sh
$ doze-aws env
export AWS_ENDPOINT_URL=http://127.0.0.1:4566
export AWS_REGION=us-east-1
export AWS_DEFAULT_REGION=us-east-1
export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
```

It also unsets what would get in the way, such as a leftover session token or an address for a single service. To go back to real AWS in that terminal, `eval "$(doze-aws env --unset)"`, or close it. For other shells there's `--shell fish` and `--shell powershell`.

Then [connect your own code](/docs/aws/connect/).

## The commands

| Command | What it does |
|---|---|
| `doze-aws` | Runs it |
| `doze-aws env` | Prints the variables above |
| `doze-aws doctor` | Checks what could be wrong |
| `doze-aws config print` | Shows every setting, its value and where the value came from |
| `doze-aws apply FILE` | Makes what's in a [CloudFormation template](/docs/aws/cloudformation/), and shows each step |
| `doze-aws export` | Prints the template a stack was made from |
| `doze-aws data` | Shows what's kept, empties it or deletes it |
| `doze-aws version` | The version and the services |

The commands find the running program through the same settings as it does. If you start it with `--listen` or another data folder, give the commands the same, or put it in [a file](/docs/aws/settings/#in-a-file) that all of them read.

### When something is wrong

```sh
$ doze-aws doctor

  doze-aws doctor 0.3.15

    ok  running    pid 4242 at http://127.0.0.1:4566, 21 services …
    ok  port       127.0.0.1:4566 is this doze-cloud
    ok  data       ./doze-aws-data, held by the running doze-cloud
    ok  disk       780 GB free
    ok  kept       3.2 MB kept in the data directory
    ok  shell      AWS_ENDPOINT_URL is http://127.0.0.1:4566

  Everything is in order.
```

Where something needs you, it says what to do. The exit code is 1 if something is broken. The last line is the one that most often explains a surprise: in this terminal, would the `aws` command go here or to the real AWS?

## The console

`http://127.0.0.1:4567`, one above the port of the APIs. It has no sign-in, so it's only offered on this computer; asking for it on another address stops the start. If the port is taken, doze-cloud says so and runs without the console. `--no-console` leaves it out.

## The data

```sh
$ doze-aws data
doze-cloud keeps 3.2 MB in ./doze-aws-data

  Lambda       74 KB   7 functions
  SQS          68 KB   8 queues    largest: receipts-to-send 412 B
  S3           66 KB   5 buckets
  …
```

`doze-aws data sqs` lists the queues, and `doze-aws data s3 receipts` looks into one bucket.

| To | |
|---|---|
| Empty one thing and keep it | `doze-aws data empty sqs pick-lists` |
| Delete only the old part | `doze-aws data empty s3 receipts --older-than 7d` |
| Delete all of one service | `doze-aws data reset sqs` |
| Delete everything | `doze-aws data reset` |
| Give freed space back to the disk | `doze-aws data compact` |

Each says what will go and asks. `--dry-run` only says it, and `-y` doesn't ask. They work while doze-cloud runs and while it doesn't.

One data folder belongs to one running doze-cloud. For two side by side, give the second a folder and a port:

```sh
$ doze-aws --listen 127.0.0.1:4666 --data-dir ./second
```

An answer is given after the change is saved, so nothing is lost if the program crashes. If the power goes on a Mac, the last moments can be lost; `--full-fsync` closes that gap and makes each write slower.

## Run only some of it

```sh
$ doze-aws --services s3,sqs
```

There's little to save. A service that nobody calls isn't loaded, and one that's been quiet for five minutes lets go of its memory. It's useful to find out what your code really calls. A call to a service you left out says how to turn it on:

```text
doze-cloud is not serving DynamoDB: it was started with
--services s3,sqs. Add dynamodb to --services (or to `services`
in doze-aws.toml) and start doze-aws again.
```

## Reach it from another computer

It has no protection worth the name in its normal state: any key is accepted, by anyone who can connect. If you still have to open it, for a phone or a virtual machine, ask it to check signatures and give it keys of your own:

```sh
$ doze-aws --listen 0.0.0.0:4566 --no-console \
    --auth verify --access-key shop --secret-key "$SHOP_SECRET"
```

Clients then need those keys, or keys [made with IAM](/docs/aws/permissions/). The addresses under `/_doze/`, which doze-cloud adds for tests and scripts, want the secret in a header, `X-Doze-Key`.

## Start with things in it

```sh
$ doze-aws --template shop.yaml
```

The template is applied as soon as it listens. That's the quick way to a set of queues and buckets that is the same for everybody. [CloudFormation](/docs/aws/cloudformation/) has the details.

---
title: Use it without doze
lead: doze-cloud is one program. Install it, start it, and point the AWS tools at it.
---

If you have doze, use [a block in your project](/docs/aws/in-a-project/) instead. This page is for running it by hand.

## Install it

On a Mac with Apple silicon, or on Linux:

```sh
$ curl -fsSL https://doze-dev.com/install.sh | sh -s -- doze-cloud
```

Or with Homebrew, `brew install doze-dev/tap/doze-cloud`.

The first puts the program under `~/.local`, checks that the download is the released one, and starts nothing. Run it again to update. On Linux it needs glibc 2.35, which Ubuntu 22.04, Debian 12, Fedora 36 and newer ones have.

To do it by hand, take the file for your system from [the releases](https://github.com/doze-dev/doze-cloud/releases), check it against `checksums.txt`, and unpack it. On a Mac, fetch it with `curl`: it isn't notarised by Apple, and macOS refuses to open a copy that a browser downloaded.

The word after the program's name is the cloud it answers for: `doze-cloud aws`.

## Start it

```sh
$ doze-cloud aws

  doze-cloud is up

    endpoint   http://localhost:4566
    console    http://127.0.0.1:4567
    serving    21 services in us-east-1, account 000000000000
    data       ./doze-cloud-aws-data
```

It listens for this computer only. Everything it keeps is in `doze-cloud-aws-data`, in the folder you started it from. Ctrl-C stops it, and the next start in that folder goes on where you were.

In another terminal, point the AWS tools at it:

```sh
$ eval "$(doze-cloud aws env)"
$ aws sqs create-queue --queue-name pick-lists
{
    "QueueUrl": "http://localhost:4566/000000000000/pick-lists"
}
```

`doze-cloud aws env` prints five variables:

```sh
$ doze-cloud aws env
export AWS_ENDPOINT_URL=http://localhost:4566
export AWS_REGION=us-east-1
export AWS_DEFAULT_REGION=us-east-1
export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
```

It also unsets what would get in the way, such as a leftover session token or an address for a single service. To go back to real AWS in that terminal, `eval "$(doze-cloud aws env --unset)"`, or close it. For other shells there's `--shell fish` and `--shell powershell`.

Then [connect your own code](/docs/aws/connect/).

## The commands

| Command | What it does |
|---|---|
| `doze-cloud aws` | Runs it |
| `doze-cloud aws env` | Prints the variables above |
| `doze-cloud aws doctor` | Checks what could be wrong |
| `doze-cloud aws config print` | Shows every setting, its value and where the value came from |
| `doze-cloud aws apply FILE` | Makes what's in a [CloudFormation template](/docs/aws/cloudformation/), and shows each step |
| `doze-cloud aws export` | Prints the template a stack was made from |
| `doze-cloud aws data` | Shows what's kept, empties it or deletes it |
| `doze-cloud aws version` | The version and the services |

The program used to be called `doze-aws`. If you have a `doze-aws-data` folder, a `doze-aws.toml` or `DOZE_AWS_` variables from then, they still work, and the start tells you the new names.

The commands find the running program through the same settings as it does. If you start it with `--listen` or another data folder, give the commands the same, or put it in [a file](/docs/aws/settings/#in-a-file) that all of them read.

### When something is wrong

```sh
$ doze-cloud aws doctor

  doze-cloud aws doctor

    ok  running    pid 4242 at http://localhost:4566, 21 services in us-east-1
    ok  port       127.0.0.1:4566 is this doze-cloud
    ok  data       ./doze-cloud-aws-data, held by the running doze-cloud
    ok  disk       780 GB free
    ok  kept       3.2 MB kept in the data directory
    ok  shell      AWS_ENDPOINT_URL is http://localhost:4566

  Everything is in order.
```

Where something needs you, it says what to do. The exit code is 1 if something is broken. The last line is the one that most often explains a surprise: in this terminal, would the `aws` command go here or to the real AWS?

## The console

`http://127.0.0.1:4567`, one above the port of the APIs. It has no sign-in, so it's only offered on this computer; asking for it on another address stops the start. If the port is taken, doze-cloud says so and runs without the console. `--no-console` leaves it out.

## The data

```sh
$ doze-cloud aws data
doze-cloud keeps 3.2 MB in ./doze-cloud-aws-data

  Lambda       74 KB   7 functions
  SQS          68 KB   8 queues    largest: receipts-to-send 412 B
  S3           66 KB   5 buckets
  …
```

`doze-cloud aws data sqs` lists the queues, and `doze-cloud aws data s3 receipts` looks into one bucket.

| To | |
|---|---|
| Empty one thing and keep it | `doze-cloud aws data empty sqs pick-lists` |
| Delete only the old part | `doze-cloud aws data empty s3 receipts --older-than 7d` |
| Delete all of one service | `doze-cloud aws data reset sqs` |
| Delete everything | `doze-cloud aws data reset` |
| Give freed space back to the disk | `doze-cloud aws data compact` |

Each says what will go and asks. `--dry-run` only says it, and `-y` doesn't ask. They work while doze-cloud runs and while it doesn't.

One data folder belongs to one running doze-cloud. For two side by side, give the second a folder and a port:

```sh
$ doze-cloud aws --listen 127.0.0.1:4666 --data-dir ./second
```

An answer is given after the change is saved, so nothing is lost if the program crashes. If the power goes on a Mac, the last moments can be lost; `--full-fsync` closes that gap and makes each write slower.

## Run only some of it

```sh
$ doze-cloud aws --services s3,sqs
```

There's little to save. A service that nobody calls isn't loaded, and one that's been quiet for five minutes lets go of its memory. It's useful to find out what your code really calls. A call to a service you left out says how to turn it on:

```text
doze-cloud is not serving DynamoDB: it was started with
--services s3,sqs. Add dynamodb to --services (or to `services`
in doze-cloud-aws.toml) and start doze-cloud aws again.
```

## Reach it from another computer

It has no protection worth the name in its normal state: any key is accepted, by anyone who can connect. If you still have to open it, for a phone or a virtual machine, ask it to check signatures and give it keys of your own:

```sh
$ doze-cloud aws --listen 0.0.0.0:4566 --no-console \
    --auth verify --access-key shop --secret-key "$SHOP_SECRET"
```

Clients then need those keys, or keys [made with IAM](/docs/aws/permissions/). The addresses under `/_doze/`, which doze-cloud adds for tests and scripts, want the secret in a header, `X-Doze-Key`.

## Start with things in it

```sh
$ doze-cloud aws --template shop.yaml
```

The template is applied as soon as it listens. That's the quick way to a set of queues and buckets that is the same for everybody. [CloudFormation](/docs/aws/cloudformation/) has the details.

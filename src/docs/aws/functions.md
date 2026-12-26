---
title: Functions, APIs and workflows
lead: Lambda runs your code on your computer. Queues, files and schedules start it, API Gateway puts it on the web, and Step Functions strings several together.
---

A Lambda function is a piece of code that something else starts. Here it runs as an ordinary program on your computer, so it starts quickly and you see its output at once.

## Your first function

```python
# app.py
def main(event, context):
    for record in event["Records"]:
        print("packing", record["body"])
    return {"packed": len(event["Records"])}
```

```sh
$ zip -j ship.zip app.py
$ aws lambda create-function --function-name ship \
    --runtime python3.13 --handler app.main \
    --role arn:aws:iam::000000000000:role/ship \
    --zip-file fileb://ship.zip
$ aws lambda invoke --function-name ship \
    --payload '{"Records":[{"body":"A-1042"}]}' \
    --cli-binary-format raw-in-base64-out out.json
$ cat out.json
{"packed": 1}
```

After a change, zip it again and send it:

```sh
$ zip -j ship.zip app.py
$ aws lambda update-function-code --function-name ship \
    --zip-file fileb://ship.zip
```

The role must be written, and needn't exist. If it doesn't, you get a warning in the log, because AWS would refuse.

## Which languages

doze-cloud doesn't bring the languages. It uses what's installed on your computer:

| Runtime | Needs |
|---|---|
| `python3.x` | `python3` |
| `nodejs…` | `node` |
| `ruby3.x`, `ruby4.x` | `ruby` |
| `provided.al2023`, `provided.al2` | Nothing. It runs the program in the zip, for Go and Rust. Build it for your computer, not for Linux. |
| `java…`, `dotnet…` | `java`, `dotnet`. These start, but nobody has tested them enough. |

> The version isn't enforced. A function for `python3.13` runs on whichever `python3` you have. If the version matters, use a [container image](#functions-from-an-image).

If the language isn't there, the function is still made. The first call fails with `Runtime.LaunchError`, and the log says what's missing. When you run doze-cloud by hand, `DOZE_LAMBDA_PYTHON`, `DOZE_LAMBDA_NODE`, `DOZE_LAMBDA_RUBY`, `DOZE_LAMBDA_JAVA` and `DOZE_LAMBDA_DOTNET` can name another program to use.

Since it's a program on your computer, it can also do what your programs can: read your files, use all your memory. `MemorySize` is passed on and not enforced.

## Warm and cold

The first call starts a process. That's a **cold** start. Then the process stays, waiting for the next call, and calls that find it are **warm**:

```text
 call 1  ─▶ start the process ─▶ your set-up code ─▶ main()
 call 2  ─────────────────────────────────────────▶ main()
 call 3  ─────────────────────────────────────────▶ main()
            … 5 minutes with no call …
 call 4  ─▶ start the process ─▶ your set-up code ─▶ main()
```

So what your code keeps in a global variable is still there at the second call and gone at the fourth. That's true on AWS as well, and a good source of bugs. To try it, **Make the next call cold** in [the Lab](/docs/aws/the-lab/#events-that-happen-once).

Calls at the same time get a process each, up to 8 for one version of a function and 32 in all. A call that takes longer than the function's `Timeout` is stopped, as on AWS: `Task timed out after 3.00 seconds`.

## Logs

What the function prints goes to CloudWatch Logs:

```sh
$ aws logs tail /aws/lambda/ship --format short
2026-12-26T03:59:23 START RequestId: b9769be9-f101-4c9b-a8ab-492…
2026-12-26T03:59:23 packing A-1042
2026-12-26T03:59:23 END RequestId: b9769be9-f101-4c9b-a8ab-49214…
2026-12-26T03:59:23 REPORT RequestId: b9769be9-f101-4c9b-a8ab-49…
```

`--follow` keeps it open. The console shows the same on the function's page, and in a project `doze logs aws` has every function's output together. To get it with the answer, add `--log-type Tail` to `invoke`.

The lines are written just after the answer, so a test that reads them at once should wait for `REPORT`. A cold start has an `Init Duration` in that line. `Max Memory Used` isn't reported.

## Call other services from a function

A function gets `AWS_ENDPOINT_URL`, a region and keys by itself. The AWS library in it talks to doze-cloud with nothing for you to set. The [path style](/docs/aws/connect/#s3-and-path-style) of S3 is still yours.

Its keys are those of its role. That's a difference from your own programs: what a function does is [checked against the role](/docs/aws/permissions/).

## What can start a function

| | How |
|---|---|
| Your code or the `aws` command | `invoke`. With `--invocation-type Event` it runs in the background and is tried twice more if it fails. |
| A queue, a Kinesis stream, a DynamoDB stream | An event source mapping, below |
| A new file in S3 | [A notification](/docs/aws/storage/#tell-something-about-new-files) |
| A topic, a rule, a schedule | [A subscription or a target](/docs/aws/messaging/) |
| A web request | [An API](#apis), or [an address of its own](#an-address-without-an-api) |
| A workflow | [Step Functions](#workflows) |

For a queue:

```sh
$ aws lambda create-event-source-mapping --function-name ship \
    --event-source-arn \
    arn:aws:sqs:us-east-1:000000000000:pick-lists
```

From now on each message starts `ship`, with up to ten in one call. If the function fails, the messages come back and are tried again. The queue's visibility timeout has to be at least as long as the function's timeout, or this is refused, as on AWS.

Filters, batch windows, reporting only the failed messages, splitting a failing batch and sending failures on all work. Kafka and Amazon MQ as a source don't.

## In a doze project

Write the function in the module's block. You need no tool and no zip file, only its folder:

```hcl
stack = "market"

module aws "aws" {
  queue "pick-lists" {
    visibility = 60
  }

  function "ship" {
    runtime = "python3.13"
    handler = "app.main"
    code    = "functions/ship"
    timeout = 30

    trigger {
      queue = "pick-lists"
    }
  }
}
```

It's there after `doze up`, and each message in `pick-lists` starts it. After a change in the folder, `doze sync` puts the new code in place. What it prints is in `doze logs aws`. It gets the address, region and keys of doze-cloud by itself, and the permission to be started by its queue comes with the block too.

A queue's `visibility` has to be at least the function's `timeout`, as on AWS. [The block's page](/registry/doze/aws/function/) has its other arguments and triggers.

### With the tool you use for AWS

If your functions are in a SAM template or a CDK app already, keep them there. A [task](/docs/reference/doze-hcl/#task) can deploy them before your code starts:

```hcl
stack = "market"

module aws "aws" {
  queue "pick-lists" {}
}

task "functions" {
  run    = "./deploy-functions.sh"
  inputs = ["template.yaml", "functions/**"]
  env    = env_of(module.aws)
}

app "orders" {
  run   = "bun src/index.ts"
  port  = 8003
  env   = env_of(module.aws)
  after = [task.functions]
}
```

With SAM, `deploy-functions.sh` is one line:

```sh
sam deploy -t template.yaml --stack-name shop --resolve-s3 \
  --capabilities CAPABILITY_IAM --no-confirm-changeset \
  --no-fail-on-empty-changeset
```

It runs the first time, and again when the template or a function changes. After `doze reset aws` it runs again too, since everything it made is gone.

## APIs

API Gateway turns web requests into calls of a function. This makes an HTTP API with one route:

```python
# product.py
import json

PRICES = {"oat-milk": 120, "chickpeas": 85}

def main(event, context):
    product = event["pathParameters"]["id"]
    return {
        "statusCode": 200 if product in PRICES else 404,
        "headers": {"content-type": "application/json"},
        "body": json.dumps(
            {"product": product, "price": PRICES.get(product)}
        ),
    }
```

```sh
$ zip -j product.zip product.py
$ aws lambda create-function --function-name product \
    --runtime python3.13 --handler product.main \
    --role arn:aws:iam::000000000000:role/product \
    --zip-file fileb://product.zip
$ aws apigatewayv2 create-api --name shop --protocol-type HTTP \
    --route-key 'GET /products/{id}' \
    --target arn:aws:lambda:us-east-1:000000000000:function:product \
    --query ApiEndpoint --output text
http://127.0.0.1:4566/_aws/execute-api/zoni12160m
$ curl http://127.0.0.1:4566/_aws/execute-api/zoni12160m\
/products/oat-milk
{"product": "oat-milk", "price": 120}
```

An API has two addresses:

| | |
|---|---|
| By path | `http://127.0.0.1:4566/_aws/execute-api/<api>/<path>` |
| By name | `http://<api>.execute-api.us-east-1.localhost:4566/<path>`, when a page must be at the root |

In a project, put its address in place of `127.0.0.1` or `localhost`: `http://<api>.execute-api.us-east-1.aws.market.doze:4566/<path>`. What the commands print is right already, if you called them at that address.

A REST API, the older kind, has its stage in front of the path: `…/<api>/Prod/products/oat-milk`. HTTP APIs have a stage called `$default` that doesn't show.

All three kinds work: REST, HTTP and WebSocket, whose address starts with `ws://`. So do authorizers, including ones that check a token from an identity provider, request and response templates, usage plans with their limits, and calling another web server in place of a function. Domain names of your own are kept and not served.

Changes to a REST API show after a new deployment, as on AWS.

### An address without an API

A function can have one directly:

```sh
$ aws lambda create-function-url-config --function-name product \
    --auth-type NONE --query FunctionUrl --output text
http://<id>.lambda-url.us-east-1.localhost:4566/
```

In a project it ends in the project's address, `…us-east-1.aws.market.doze:4566/`. `http://127.0.0.1:4566/_aws/lambda-url/us-east-1/<id>/` is the same place. On AWS, everybody may call it only after you add a permission for that. Here it works without, and the log tells you which permission is missing.

## Workflows

Step Functions runs a series of steps written as JSON. This one has an order packed, waits, and tells the customer:

```json
{
  "StartAt": "Pack",
  "States": {
    "Pack": {
      "Type": "Task",
      "Resource": "arn:aws:states:::lambda:invoke",
      "Parameters": {
        "FunctionName": "ship",
        "Payload": { "Records": [{ "body.$": "$.order" }] }
      },
      "ResultPath": "$.pack",
      "Next": "Wait for the rider"
    },
    "Wait for the rider": {
      "Type": "Wait",
      "Seconds": 60,
      "Next": "Tell the customer"
    },
    "Tell the customer": {
      "Type": "Task",
      "Resource": "arn:aws:states:::sqs:sendMessage",
      "Parameters": {
        "QueueUrl": "http://127.0.0.1:4566/000000000000/receipts",
        "MessageBody.$": "$.order"
      },
      "End": true
    }
  }
}
```

```sh
$ aws stepfunctions create-state-machine --name fulfil \
    --role-arn arn:aws:iam::000000000000:role/fulfil \
    --definition file://fulfil.json
$ aws stepfunctions start-execution --input '{"order":"A-1042"}' \
    --state-machine-arn \
    arn:aws:states:us-east-1:000000000000:stateMachine:fulfil
```

The console draws the run, with what went into each step and what came out:

![One order's run in the console, drawn step by step](/media/aws-step-functions.webp)

In a project, a workflow can be declared as [`state_machine`](/registry/doze/aws/state_machine/).

A run that's waiting survives a restart of doze-cloud and goes on afterwards. Standard and express workflows, retries, catching errors, parallel steps, maps, and waiting for somebody's answer all work.

**Waits take real time.** When you run doze-cloud by hand, `DOZE_SFN_WAIT_SCALE=0.01` makes them, and the pauses between retries, a hundred times shorter. `DOZE_LAMBDA_DURABLE_WAIT_SCALE` does the same for durable functions. To replace steps with prepared answers in a test, `SFN_MOCK_CONFIG` takes the mock file that AWS's Step Functions Local reads.

### Start one, and wait for it

Two calls, `StartSyncExecution` and `TestState`, are special. The AWS libraries put `sync-` in front of the address for them, so they look for `sync-127.0.0.1` and find nobody. Turn that off:

| | |
|---|---|
| The `aws` command | `AWS_DISABLE_HOST_PREFIX_INJECTION=true` |
| JavaScript | `new SFNClient({ disableHostPrefix: true })` |
| Python | `Config(inject_host_prefix=False)`, from `botocore.config` |

## Functions from an image

A function can also be a container image. It then runs in a container, with the exact version of the language it's made for, and its memory limit holds. It needs a container engine: doze's own in a project, or one you have. No engine is touched before the first call.

1. Build it from one of AWS's base images, as you would for AWS:

   ```text
   FROM public.ecr.aws/lambda/python:3.13
   COPY app.py ${LAMBDA_TASK_ROOT}
   CMD ["app.main"]
   ```

2. Build it under the name the function will use, and make the function:

   ```sh
   $ docker build -t shop/ship:1 .
   $ aws lambda create-function --function-name ship-image \
       --package-type Image --code ImageUri=shop/ship:1 \
       --role arn:aws:iam::000000000000:role/ship
   ```

At the first call doze-cloud looks for the image in the engine, then in [its own ECR](/docs/aws/ecs-ecr/#ecr), and otherwise has the engine download it. The address of a real ECR image works for the first two, so a template written for AWS needs no change.

- **Which engine?** In a project, doze's own, or the one named in [`containers`](/registry/doze/aws/containers/). By hand, `--containers-socket`, then `DOCKER_HOST`, then the first that answers of doze-containers, Docker Desktop, OrbStack, Colima and Podman. If there's none, the call fails and says where it looked.
- **Another processor.** Without `Architectures`, the image runs for your computer's own. AWS takes Intel's unless you say `arm64`, so say it if that's what you build. An image made for the wrong one is refused with the line to build it again.
- **From inside**, `AWS_ENDPOINT_URL` is an address that works there. In a project on a Mac, the container also reaches your other blocks by their names.
- **Clean-up.** doze-cloud removes the containers it started, and no others. It never removes images.

Not on Windows, and not with rootless Docker on Linux. Podman works there.

## Limits

- A layer from another account is accepted, and the function runs without it, with a warning. Your own layers work.
- `ParallelizationFactor` above 1, tumbling windows and enhanced fan-out for streams aren't there.
- Provisioned concurrency says it's ready and keeps nothing warm.
- Code signing, and the settings for runtime updates and recursion, are kept and do nothing.
- Of the Lambda metrics, only `AsyncEventsDropped` is recorded.

[Lambda](/cloud/aws/lambda/), [API Gateway](/cloud/aws/api-gateway/) and [Step Functions](/cloud/aws/step-functions/) have every operation.

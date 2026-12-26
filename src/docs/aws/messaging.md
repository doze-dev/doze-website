---
title: Queues, topics and events
lead: SQS, SNS, EventBridge, schedules and Kinesis. They deliver for real, to each other and to your code, and you can look inside without disturbing anything.
---

These services hand work from one program to another. A quick guide if the names are new:

| | What it's for |
|---|---|
| **SQS**, a queue | A list of jobs. Each is done by one worker, then deleted. |
| **SNS**, a topic | One message, copied to everybody who subscribed |
| **EventBridge** | Events from many places, sent on by rules that look inside them |
| **EventBridge Scheduler** | Something that happens at a time, once or again and again |
| **Kinesis** | A stream in order that several programs read, each at its own pace |

A common way to put them together, and the example of this page:

```text
              ┌──▶ queue "pick-lists" ──▶ the warehouse
 orders ──▶ topic                │ failed 5 times
              │                  ▼
              │           "pick-lists-dlq"
              └──▶ queue "receipts-to-send" ──▶ the mailer
```

```hcl
stack = "market"

module aws "aws" {
  queue "pick-lists" {
    dlq          = "auto"
    max_receives = 5
  }

  queue "receipts-to-send" {}

  topic "orders-placed" {
    subscribe {
      queue  = "pick-lists"
      raw    = true
      filter = "{\"city\": [\"Pune\"]}"
    }

    subscribe {
      queue = "receipts-to-send"
      raw   = true
    }
  }
}
```

## Queues

A queue's address has your account number in it. Don't build it by hand, ask for it:

```sh
$ aws sqs get-queue-url --queue-name pick-lists \
    --query QueueUrl --output text
http://127.0.0.1:4566/000000000000/pick-lists
$ aws sqs send-message \
    --queue-url http://127.0.0.1:4566/000000000000/pick-lists \
    --message-body '{"order":"A-1041"}'
```

Standard and FIFO queues, delays, long waits, batches and dead letters all behave as on AWS, with its limits: a message can have 1 MiB, a batch ten messages.

> A message that was taken and not deleted comes back after 30 seconds, or what you set as `visibility`. If your worker takes longer than that, somebody else gets the same job. It's the commonest mistake with queues, and it shows here as it does on AWS.

### Look without taking

`receive-message` hides a message from the real worker. To only look, use the console, or this address, which changes nothing:

```sh
$ curl -s \
  'http://127.0.0.1:4566/_doze/sqs/us-east-1/pick-lists/peek?max=5'
{
  "Messages": [
    {
      "MessageId": "4db8bbbf-145f-491a-83b0-2f9fb60a8015",
      "MD5OfBody": "1c03ec6b5767480346ffc97fbf512c90",
      "Body": "{\"order\":\"A-1041\"}",
      "Attributes": {
        "SentTimestamp": "1798237640350",
        "ApproximateReceiveCount": "0",
        "ApproximateFirstReceiveTimestamp": "0"
      }
    }
  ]
}
```

It gives ten messages unless you say `max`, up to 100. `ApproximateReceiveCount` is how often a worker has had it.

![A queue in the console, with its messages and what's connected to it](/media/aws-sqs.webp)

### Messages that keep failing

With `dlq = "auto"` and `max_receives = 5`, a message that was taken five times and never deleted moves to `pick-lists-dlq`. There it waits for you, and the others go on.

When you've fixed the worker, send them back, from the queue's page in the console or with:

```sh
$ aws sqs start-message-move-task --source-arn \
    arn:aws:sqs:us-east-1:000000000000:pick-lists-dlq
```

A FIFO queue is declared with `fifo = true`, and its name ends in `.fifo`: `queue "labels" { fifo = true }` makes `labels.fifo`.

AWS makes you wait 60 seconds before you can use a deleted queue's name again, or purge a queue twice. So does doze-cloud. When you run it by hand, `--sqs-skip-60s-waits` turns that off, which test suites like.

## Topics

```sh
$ aws sns publish \
    --topic-arn arn:aws:sns:us-east-1:000000000000:orders-placed \
    --message '{"order":"A-1042"}' \
    --message-attributes \
    '{"city":{"DataType":"String","StringValue":"Pune"}}'
```

With the block above, `receipts-to-send` gets every order, `pick-lists` only those from Pune. `raw = true` delivers your message as you wrote it. Without it, SNS wraps it in an envelope with the topic and the time, and your code has to unwrap it.

A topic can send to a queue, a function, or a web address. A web address is really called, first with a request to confirm the subscription, as on AWS.

**Email, text messages and phone notifications** aren't sent. The subscription is accepted, and nothing goes out. AWS makes you confirm a phone number with a code before you may text it; here the code is in the log, and at `/_doze/sns/DozeSmsSandbox?Region=us-east-1`.

## Events and rules

A rule looks at each event on a bus and sends on those that match. This one wants big orders only:

```hcl
stack = "market"

module aws "aws" {
  queue "orders-to-check" {}

  rule "big-orders" {
    targets = ["queue:orders-to-check"]
    pattern = <<-JSON
      {
        "source": ["shop.orders"],
        "detail": { "total": [{ "numeric": [">", 1000] }] }
      }
    JSON
  }
}
```

```sh
$ aws events put-events --entries '[{
    "Source": "shop.orders",
    "DetailType": "order placed",
    "Detail": "{\"order\":\"A-1042\",\"total\":1450}"
  }]'
{
    "FailedEntryCount": 0,
    …
```

`FailedEntryCount: 0` means the bus took the event, not that a rule matched. When nothing arrives, test the pattern by itself with `aws events test-event-pattern`, or look at **Live** in the console, where the event and its deliveries are drawn.

Other things work too: buses of your own, archives and replays, changing the event on its way, and API destinations. Those last ones make real calls to the web.

A `target` in `doze.hcl` is a queue, a topic or a function of the same block. For anything else, make the rule with CloudFormation or the `aws` command.

## Schedules

There are two kinds. A `rule` with a `schedule` in `doze.hcl` is the older one and reads its times in UTC. EventBridge Scheduler knows time zones, and single moments:

```sh
$ aws scheduler create-schedule --name nightly-stock \
    --schedule-expression 'cron(0 2 * * ? *)' \
    --schedule-expression-timezone Asia/Kolkata \
    --flexible-time-window Mode=OFF \
    --target '{
      "Arn": "arn:aws:sqs:us-east-1:000000000000:stock-counts",
      "RoleArn": "arn:aws:iam::000000000000:role/scheduler",
      "Input": "{\"job\":\"stock\"}" }'
```

The role needn't exist. You get a warning in the log if it doesn't, because AWS would refuse.

### Don't wait until two at night

Fire it now:

```sh
$ curl -s -X POST http://127.0.0.1:4566/_doze/scheduler/\
us-east-1/default/nightly-stock/fire
{"ScheduleArn":"arn:aws:scheduler:us-east-1:000000000000:schedule/…",
 "Outcome":"DELIVERED","Error":null, …}
```

`default` is the schedule's group. The schedule keeps its next time. The console has a button for it, on the schedule's page.

> A schedule only fires while doze-cloud runs, and in a project it [goes to sleep](/docs/aws/in-a-project/#sleeping) when nobody calls it. What a repeating schedule missed isn't made up for. One for a single moment, with `at(…)`, fires when doze-cloud is back.

## Kinesis

```sh
$ aws kinesis create-stream --stream-name clicks --shard-count 1
$ aws kinesis put-record --stream-name clicks \
    --partition-key asha --data '{"page":"/oat-milk"}' \
    --cli-binary-format raw-in-base64-out
```

Streams, shards, splitting and merging, and consumers that are pushed to work. A stream is ready at once.

If you're choosing for a new project and don't need AWS's own, [Kafka](/docs/kafka/overview/) does the same job.

## Permissions between services

On AWS, a topic may only write to a queue whose policy allows it, and forgetting that is a classic: everything looks right and nothing arrives. Here the message is delivered, and the log says what AWS would have done:

```text
iam soft mode: SNS delivery would be refused: the queue's policy
does not let arn:aws:sns:us-east-1:000000000000:orders-placed
send to it
```

You'll see that line for what you declare in `doze.hcl` too. The block connects a topic to a queue and doesn't write the queue's policy. It works here; in the template you deploy to AWS, the policy has to be there. A bucket's notifications to a queue need one as well, and that isn't even warned about. [Permissions](/docs/aws/permissions/) has the whole story.

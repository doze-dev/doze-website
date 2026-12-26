---
title: In your tests
lead: Test against the real calls, with no pretend library in between. How to start with nothing, wait properly, and look at what your code sent.
---

A test that replaces the AWS library with a stand-in checks what you believe about AWS. With doze-cloud, your code makes the real calls, and the test looks at what came of them.

```js
import { test, expect } from "bun:test";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { placeOrder } from "../src/orders";

const s3 = new S3Client({ forcePathStyle: true });

test("a receipt is stored for each order", async () => {
  const order = await placeOrder({ product: "oat-milk", count: 2 });

  const found = await s3.send(
    new GetObjectCommand({
      Bucket: "receipts",
      Key: `2026/${order.id}.txt`,
    }),
  );
  expect(await found.Body.transformToString()).toContain("oat-milk");
});
```

## Run them

**In a doze project**, give the tests a module of their own, so they don't empty the queues you work with. A `manual` task has the right address:

```hcl
stack = "market"

module aws "testaws" {
  port = 4600

  bucket "receipts" {}
  queue "pick-lists" {}
}

task "test" {
  run    = "bun test"
  manual = true

  env = {
    AWS_ENDPOINT_URL      = module.testaws.url
    AWS_REGION            = module.testaws.region
    AWS_ACCESS_KEY_ID     = "test"
    AWS_SECRET_ACCESS_KEY = "test"
  }
}
```

```sh
$ doze task test
```

It takes nothing while no test runs, since it sleeps.

**Without doze**, start one for the run, on a port and in a folder of its own, and throw it away afterwards:

```sh
#!/bin/sh
export DOZE_AWS_LISTEN=127.0.0.1:4666
export DOZE_AWS_DATA_DIR=$(mktemp -d)
doze-aws --no-console &
trap "kill $!" EXIT
curl -s --retry 20 --retry-connrefused --retry-delay 1 \
  http://127.0.0.1:4666/_doze/health
eval "$(doze-aws env)"

aws s3 mb s3://receipts
bun test
```

The `curl` waits until it answers. Starting takes far less than a second, so one for each test file, each on its own port, is fine too.

> Make sure a test can't reach your real account. Let it stop if the variable isn't there: `if (!process.env.AWS_ENDPOINT_URL) throw new Error("not local")`.

In CI, the project's way works on Linux as it is: [In CI](/docs/guides/tests-and-ci/#in-ci). Without doze, you'd build doze-cloud there and keep the result in the CI's cache.

## Tests that don't get in each other's way

From best to simplest:

1. **Names of their own.** Each test makes a queue `pick-lists-<random>` and a bucket like it. Tests can run side by side, and nothing needs emptying.
2. **A region of their own.** Queues in `eu-west-1` and `us-east-1` don't know of each other. If your code takes the region from outside, each group of tests can have one.
3. **Empty things in between.** Then tests can't run side by side.

### Empty things between tests

These addresses are doze-cloud's own, on the same port as the APIs:

```sh
$ curl -s -X POST -H 'content-type: application/json' \
    -d '{"service": "sqs", "name": "pick-lists"}' \
    http://127.0.0.1:4566/_doze/data/empty
{"region":"us-east-1","title":"SQS","one":"queue","units":"messages",
 "items":1,"bytes":113,"freed":40960}
```

| `POST` to | With | Does |
|---|---|---|
| `/_doze/data/empty` | `service`, `name`, and `region` if there are several | Empties one queue, bucket, table or log group, and keeps it |
| `/_doze/data/reset` | `service`, or `{}` for everything | Deletes all that the service has |

Both need the `content-type` header. `"dry_run": true` in a reset only says what would go. After a reset in a project, what `doze.hcl` declares is missing until the module starts again, so `empty` is mostly what you want.

A purge through the API works once a minute, as on AWS. `empty` works always.

## Wait, but not for a fixed time

Much of AWS happens a moment after the call: a message arrives, a function runs, a line gets into the log. A test that looks at once fails now and then, and one that sleeps for two seconds is slow and fails now and then. Ask until it's there:

```js
async function until(look, ms = 5000) {
  const end = Date.now() + ms;
  for (;;) {
    const found = await look();
    if (found) return found;
    if (Date.now() > end) throw new Error("it never came");
    await new Promise((r) => setTimeout(r, 50));
  }
}
```

## Look into a queue

Receiving a message in a test hides it from your worker. Peek:

```js
const aws = process.env.AWS_ENDPOINT_URL;

const message = await until(async () => {
  const url = `${aws}/_doze/sqs/us-east-1/pick-lists/peek`;
  const { Messages = [] } = await (await fetch(url)).json();
  return Messages.find((m) => m.Body.includes("A-1041"));
});
expect(JSON.parse(message.Body).order).toBe("A-1041");
```

An empty queue answers `{}`. For a topic or an event bus, subscribe a queue in the test and look into that.

## Read the mail

Sign up, find the mail, follow its link:

```js
const aws = process.env.AWS_ENDPOINT_URL;

test("sign-up sends a link that works", async () => {
  const to = `ann+${Date.now()}@example.net`;
  await signUp(to);

  const sent = await until(async () => {
    const q = new URLSearchParams({ to, limit: "1" });
    const answer = await fetch(`${aws}/_doze/ses/messages?${q}`);
    return (await answer.json()).messages[0];
  });
  expect(sent.subject).toBe("Verify your address");

  const mail = await fetch(`${aws}/_doze/ses/messages/${sent.id}`);
  const { message } = await mail.json();
  const link = message.text.match(/https?:\/\/\S+/)[0];
  expect((await fetch(link)).status).toBe(200);
});
```

A new address for each test keeps them apart. [Email](/docs/aws/email/#read-it-from-a-program) has the other requests, and how to make a message bounce.

## Things that take their time

| | How to shorten it |
|---|---|
| A schedule | [Fire it](/docs/aws/messaging/#dont-wait-until-two-at-night) with a `POST` |
| A wait in a workflow | `DOZE_SFN_WAIT_SCALE=0.01` |
| A message that has to come back | A `visibility` of 1 second on the test's queue. A function that reads the queue needs a shorter timeout than that. |
| Purging, or making a queue again under the same name | `--sqs-skip-60s-waits` |
| A step you don't want to run | `SFN_MOCK_CONFIG`, a file with prepared answers |

The variables and the option are for doze-cloud started by hand.

## Permissions, too

Run the tests once with `doze-aws --iam enforce` and [keys that have your real policies](/docs/aws/permissions/#check-your-own-program). Then a missing permission is a failed test and not a failed deployment.

## When a test fails in a way you don't understand

Open the console's **Live** page and run it again. Each call is there with what was sent and what came back. If your call isn't there, the test talked to something else.

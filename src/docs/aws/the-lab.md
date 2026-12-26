---
title: The Lab
lead: Make a service slow, make it refuse, or cut the line, on purpose and for a few minutes. Then watch what your code does.
---

AWS has bad moments. A table is asked too often and says no. A service is away for a minute. A call takes ten seconds in place of a tenth of one. Your code has to live with it, and on a laptop it never gets to practise.

The Lab is a page of the console. In a project, `doze open --console aws`, then **Lab**. By hand it's `http://127.0.0.1:4567/lab`.

![The Lab, with its rehearsals](/media/aws-lab.webp)

## Your first rehearsal

The question: a customer opens their basket, and DynamoDB is overloaded. What do they see?

1. Start your services and open a basket, so there's something to work with.
2. In the Lab, pick **Throttle**.
3. Say which calls: DynamoDB, `Query`, the table `baskets`. Say how long: ten minutes.
4. Read the sentence the page makes of it: "Throttle every DynamoDB Query call to baskets for 10 minutes". Then start it.
5. Open the basket again.
6. Look at **Live**. The calls the Lab touched are marked with the number of the rule.
7. Press **Stop all**.

This is what the `aws` command makes of it:

```text
An error occurred (ProvisionedThroughputExceededException) when
calling the Query operation (reached max retries: 2): Rate exceeded.
(made by doze-cloud Lab rule 1)
```

The message always says that the Lab did it, so nobody spends an afternoon looking for a fault that you made.

## What it can do

| | What your code meets | Do the AWS libraries try again? |
|---|---|---|
| **Throttle** | The service's own error for "too many calls" | Yes, after a longer wait |
| **Unavailable** | 503, the service is away | Yes |
| **Internal error** | 500, the service failed | Yes |
| **Access denied** | A missing permission | No. Your code gets it at once. |
| **Slow** | The right answer, late: from 1 ms to 60 seconds, with a random bit on top if you like | Only if your timeout runs out |
| **Drop** | The connection closes, with no answer | Yes |
| **Custom error** | A status from 400 to 599 and a code of your choice | Depends on the code |

Each service has its own words for the same trouble, and the Lab uses the right ones. "Too many calls" is `SlowDown` in S3 and `ProvisionedThroughputExceededException` in DynamoDB.

A call that's refused or dropped never reaches the service, so nothing is written. In production, a connection can also die *after* the work was done. The Lab can't show you that one, so keep in mind: after a lost connection, a write may or may not have happened.

For each, the page says what it stands for in production, what good code does, and which settings of your library decide it.

## Which calls

You can narrow it down by service, by operation, by resource, by region and by caller:

- **Resource**: a queue, a table, a file as `receipts/2026/*`. `*` stands for anything and `?` for one letter.
- **Caller**: an access key. If each of your programs has [a key of its own](/docs/aws/permissions/#check-your-own-program), you can make trouble for one of them.

**How often**: every call, one in so many, or some of a hundred by chance. That choice matters. If every call fails, the tries that follow fail too, and you see what happens when the library gives up. With one in three, a second try succeeds, and you see whether your code even notices.

**How long**: from a second to a day, or until it has hit a number of calls. It ends by itself. Up to 50 rules can run at once. If two fit the same call, drop wins over fail, and fail over slow.

## Events that happen once

Some things you'd otherwise have to wait for:

| | What for |
|---|---|
| **Make the next call cold** | A Lambda function starts afresh. Does your code rely on something it kept in memory? |
| **Let an in-flight message time out** | A queue's messages that somebody took come back now. What if two workers do the same job? |
| **Fire a schedule now** | Try the nightly job in the afternoon |
| **Run the time-to-live sweep** | Items of a table whose time is up are deleted now |
| **Rest a service** | It's put away as after a quiet spell, and the next call wakes it |

## Send a call

The Lab's second tab makes one call for you. Pick an operation, and a form or a ready recipe for what you have: put a message in this queue, publish to that topic. It's handy when the program that normally does it isn't written yet. These calls come from the console, and rules don't touch them.

## Good questions to ask

| Do this | And see |
|---|---|
| Throttle one in three writes to a table | Is anything lost? Is anything written twice? |
| Slow S3 by 5 seconds | Does the page wait, or does it show the rest? |
| SQS unavailable for a minute, while orders come in | Do the orders arrive later, or never? |
| Access denied on a secret | Does the program say so clearly at its start? |
| Drop one in ten calls | Does anybody notice? They shouldn't. |

## What it leaves alone

- Calls between services, such as a topic writing to a queue
- Calls to your APIs and function addresses
- The console, and the addresses under `/_doze/`

Rules are made in the console only, and kept in memory. When doze-cloud restarts, or goes to sleep in a project, they're gone. So a rule can't be forgotten for a week, and a test can't use one.

By hand, `doze-cloud aws --lab=off` takes the Lab away.

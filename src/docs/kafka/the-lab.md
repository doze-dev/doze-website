---
title: The Lab
lead: Make the broker slow, make it fail, or cut a connection, on purpose and for a few minutes. Then watch what your code does, before production shows you.
---

Kafka in production has bad days. A broker restarts, the network stumbles, a consumer hangs. Good clients cope, if they're set up well. On a laptop nothing ever goes wrong, so you never find out.

The Lab is a page of the console. Open it:

| | |
|---|---|
| In a doze project | `doze open --console kafka`, then **Lab** |
| By hand | `http://127.0.0.1:9093/lab`, in [a build with the console](/docs/kafka/alone/#two-builds) |

## Your first rehearsal

The question: when the broker is slow, does placing an order still work?

1. Start your services and use the shop as usual, so there's something to see.
2. On the Lab page, find the recipe **Slow every Produce** and press it. A form opens, filled in with your own busiest topic.
3. Read the sentence at the bottom. It says what will happen, such as "Every Produce request to orders.placed will wait 800 ms longer before the broker answers. It ends after 10 min, or when you remove it."
4. Start it, and place an order.
5. Watch **Live**. The requests the Lab touched have a `lab` tag.
6. Press **Stop all** when you've seen enough.

Did the page wait? Did the order arrive twice? Did the service run out of memory with orders waiting? Whatever it did, you now know, and you can change it.

## Recipes

Each is a question about your code, with the form filled in to answer it.

| Recipe | The question |
|---|---|
| Slow every write | Does your producer keep up, or do sends time out and pile up? |
| Slow every read by 2 to 3 seconds | Does the lag grow and then shrink, without the group rebalancing? |
| The leader moved, for 1 in 5 writes | Does your producer try again without writing twice? |
| 1 in 10 writes times out | Is a request that seems lost sent again, and each message written once? |
| Drop an app's connections, once | Does it connect again by itself, and go on where it was? |
| Keep dropping them, for a minute | Does it wait between tries, or hammer the broker? |
| Expire a member of a group | Does it notice, join again, and do nothing twice? |
| Rebalance a group, as a deploy would | Do your consumers save their place before they hand over? |
| Compact a topic now | What's left of each key, and what do readers see? |

For each one the Lab also says what it stands for in production, what you'll see, what a good client does, and which client settings decide it.

## Make your own

A **rule** changes how the broker answers, until it ends. There are two kinds:

| Kind | What it does |
|---|---|
| **Slow** | Answers later: from 1 ms to 60 seconds, with a random bit on top if you like |
| **Fail** | Answers with an error, without doing anything |

The errors are three that real clusters give: `REQUEST_TIMED_OUT`, `NOT_LEADER_OR_FOLLOWER` and `UNKNOWN_TOPIC_OR_PARTITION`.

Then say which requests:

- **Writes or reads.** Rules work on Produce and Fetch, the two that carry messages.
- **From whom, to what.** A topic, partitions, a client or a group. In names, `*` stands for anything, and `?` for one letter. This is where [a `client.id`](/docs/kafka/connect/#give-each-program-a-name) helps.
- **How many.** Every one, 1 in 2 up to 1 in 20, or a random 10, 50 or 90 percent.
- **Until when.** 1 minute up to 1 hour, or after so many requests.

A rule can be switched off and on again while it's there. A new one for the same requests, of the same kind, takes the old one's place.

> "1 in 5" fails some requests and lets the retry through, as real trouble does. "Every request" shows what happens when retrying doesn't help. Try both.

## Do it once

These aren't rules. They happen when you press the button:

- **Drop** a client's connections: once, or again and again for 1 or 5 minutes.
- **Expire** a member of a group, as if it had gone silent.
- **Force a rebalance** of a group.
- **Compact now**: run the cleaner on a compacted topic without waiting.

After an expiry or a rebalance, look at the group's **Story** tab. It says that the Lab did it.

## What it never does

- **It doesn't change messages.** Slowing, failing and dropping happen before a request reaches the data. (Compacting does what the topic's own settings say, only sooner.)
- **It doesn't stay.** Every rule ends by itself within the hour. Nothing is saved, and a restart clears it all.
- **It doesn't lock you out.** Signing in and the console itself are never touched.

There can be 50 rules at once.

## Turn it off

By hand, `--lab=false`. It's also off when the console is off, and when you serve the console to your network, unless you say `--lab=true`. In a doze project it's always there. It does nothing until you use it.

If the broker acts strangely and you don't know why, look at the Lab page first. Someone may have left a rule running.

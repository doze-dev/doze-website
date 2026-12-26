---
title: Kafka
lead: doze has its own broker that speaks the Kafka protocol. Your clients connect to it unchanged, it starts in a moment, and it comes with a console that shows what's happening.
---

Kafka is a way for programs to pass messages without knowing about each other. One program writes "order 48210 was placed" to a **topic**. Others read the topic, each at its own pace, today or next week. The program in the middle, which keeps the topics, is the **broker**.

doze-broker is such a broker, made for one developer's laptop. It isn't a copy of Apache Kafka and shares no code with it. It's a single small program that answers the same protocol, so the Kafka library you already use can't tell the difference.

## Two ways to use it

| You have | What you write | What you get |
|---|---|---|
| **doze** | a `module kafka` block in `doze.hcl` | The broker, the console, the Lab and a schema registry. It sleeps when nobody is connected. |
| **Only the broker** | `./doze-broker` | The broker, from one downloaded file. Built from source, all the rest too. |

[In a project](/docs/kafka/in-a-project/) covers the first, [Use it without doze](/docs/kafka/alone/) the second. The pages after those are for both.

```hcl
stack = "market"

module kafka "kafka" {
  version = 4

  topic "orders.placed" {
    partitions = 3
  }
}

app "orders" {
  run = "bun src/index.ts"
  env = { KAFKA_BROKERS = module.kafka.address }
}
```

## What's in it

- **The broker.** Topics and partitions, consumer groups of every kind, transactions, compaction, retention, sign-in and permissions.
- **A console** in the browser. Read and send messages, see how far behind a group is and why it rebalanced, and watch every request as it's made.
- **A schema registry** that speaks the same API as Confluent's, for the serializers you already use.
- **The Lab.** Make the broker slow, make it fail, or drop a connection, and see what your code does. [The Lab](/docs/kafka/the-lab/).

## The words

If Kafka is new to you, these are enough to start:

```text
  topic "orders.placed"
                         offsets ─▶
  partition 0   │ 0 │ 1 │ 2 │ 3 │ 4 │ ◀─ new messages go here
  partition 1   │ 0 │ 1 │ 2 │
  partition 2   │ 0 │ 1 │ 2 │ 3 │
                          ▲
                          └─ group "warehouse" has read to here
```

| Word | Means |
|---|---|
| **Message** or **record** | A key, a value, a time, and headers if you like. Kafka doesn't look inside. |
| **Topic** | A named list of messages |
| **Partition** | A topic is split into partitions. Each keeps its messages in order. |
| **Key** | Messages with the same key go to the same partition, so they stay in order |
| **Offset** | A message's number in its partition |
| **Producer**, **consumer** | A program that writes, a program that reads |
| **Group** | Consumers that share the work. Each partition is read by one of them. |
| **Lag** | How many messages a group has still to read |

Reading a message doesn't remove it. It stays until the topic's rules say it can go.

## What it isn't

- **It's one broker.** Nothing is copied to a second machine. You can ask for a topic with three replicas and you'll get one with one.
- **It isn't for production.** It writes to disk and survives a crash, but it's made for the laptop your code is written on.
- **It isn't every API.** It answers what clients use, and says clearly when it can't do something. [The full list](/broker/compatibility/) has each request and each topic setting.

It behaves like Kafka 4.4 unless you ask for an older one: 3.9, 2.8 or 1.1. [Every setting](/docs/kafka/settings/#which-kafka-it-behaves-as) says how.

## Where to go next

- [In a project](/docs/kafka/in-a-project/), or [Use it without doze](/docs/kafka/alone/)
- [Connect a client](/docs/kafka/connect/): the lines for your language
- [Topics and messages](/docs/kafka/topics-and-messages/) and [Consumer groups](/docs/kafka/groups/): how it behaves

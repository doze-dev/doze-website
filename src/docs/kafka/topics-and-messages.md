---
title: Topics and messages
lead: Make topics, send and read messages, decide how long they're kept, and know when a message is safe.
---

## Make a topic

Four ways, all with the same result:

| Where | How |
|---|---|
| `doze.hcl` | A `topic` block: [In a project](/docs/kafka/in-a-project/#say-your-topics) |
| The console | **Topics**, then **Create topic** |
| Your code | The library's admin client |
| By using it | Send to it, or read from it, and it's made with one partition |

The last one is Kafka's usual behaviour. `auto_create_topics = false` in the block, or `--auto-create-topics=false` by hand, turns it off, so that a misspelt name is an error. `default_partitions` or `--default-partitions` says how many partitions such a topic gets.

A name has up to 249 letters, digits, dots, dashes and underscores.

### How many partitions?

Partitions decide how many consumers of one group can work at the same time, and they're the only place where order is kept. For a laptop, 1 is easiest to follow. 3 is a good choice if production has several, because then you'll notice code that wrongly counts on order across the whole topic.

You can add partitions later. You can't take them away. And after adding some, a key may land in another partition than before.

A topic can have up to 1,000. That's a limit you can raise with `--max-partitions` when you run the broker by hand.

## Send and read

From your code, with [any client](/docs/kafka/connect/). By hand, the console is the most comfortable: open a topic and press **Produce**. You fill in the key, the value and headers. If the topic [has a schema](/docs/kafka/schemas/), the console encodes the value with it.

The topic's **Messages** tab shows the newest messages of every partition. Look for a key, jump to an offset, or start from a time. **Live tail** follows new messages as they arrive, from up to 32 topics in one list.

With `kcat`:

```sh
$ kcat -b 127.0.0.1:9092 -t orders.placed -C -o -5 -e   # last 5
$ kcat -b 127.0.0.1:9092 -t orders.placed -C -o 120     # from 120
$ echo 'ord-48212|{"total":4.20}' | \
    kcat -b 127.0.0.1:9092 -t orders.placed -P -K '|' -H source=web
```

Looking at messages this way uses no group, so it changes nothing for your programs.

## How long messages are kept

> Unless you say otherwise, for ever. Kafka's own default is a week; here nothing disappears that you didn't ask to go.

There are two ways to let old messages go.

### By age or size

| | For all topics | For one topic |
|---|---|---|
| Age | `retention = "7d"` | `"retention.ms" = 604800000` |
| Size of each partition | `retention_bytes = 1073741824` | `"retention.bytes" = 1073741824` |

The first column goes in the `module kafka` block, the second in a topic's `config`. By hand, the broker has `--retention-ms` and `--retention-bytes`.

A partition is stored as a row of files, called segments. The broker removes whole segments, the oldest first, and looks every five minutes. So a message can live somewhat longer than you said, never shorter. The topic's **Log** tab in the console shows its segments, what will go, and when.

### The newest of each key

Some topics hold the present state of things rather than events: the price of each product, the address of each customer. There you want the last message of each key, and none of the older ones. That's compaction:

```hcl
stack = "market"

module kafka "kafka" {
  version = 4

  topic "products" {
    config = { "cleanup.policy" = "compact" }
  }
}
```

The cleaner looks every 15 seconds and works on what's old enough. A message with a key and no value means "delete this key". To see the result without waiting, use **Compact now** in [the Lab](/docs/kafka/the-lab/#do-it-once).

`"compact,delete"` does both.

## A topic's settings

Every setting Kafka has for topics is accepted by its own name, and checked the way Kafka checks it. Change them in `doze.hcl`, with an admin client, or on the topic's **Config** tab, which explains each one.

These do something:

| Setting | A change counts |
|---|---|
| `cleanup.policy`, `compression.type`, `max.message.bytes`, `message.timestamp.type`, `message.timestamp.before.max.ms`, `message.timestamp.after.max.ms` | at the next request |
| `segment.bytes`, `segment.ms`, `index.interval.bytes` | at the next message |
| `min.cleanable.dirty.ratio`, `min.compaction.lag.ms`, `max.compaction.lag.ms`, `delete.retention.ms` | at the cleaner's next look |
| `retention.ms`, `retention.bytes` | at the next retention check |

The others are kept and shown, and have no effect here. They're about replicas, which one broker doesn't have (`min.insync.replicas`, for example), about storage in a cloud, or about how Kafka itself writes files. [The compatibility page](/broker/compatibility/) lists each.

### Large messages

The limit is about 1 MB for a batch, as in Kafka. To send larger ones, raise it for the topic with `"max.message.bytes"`, and in your producer (`max.request.size` in Java, `message.max.bytes` in librdkafka). For something really large, store the file elsewhere and send its address.

A compressed batch may unpack to at most 64 MB.

## When a message is safe

Your producer chooses with `acks`:

| `acks` | The broker answers |
|---|---|
| `0` | never |
| `1` | when the message is written |
| `all` | when the message is written, as a single Kafka broker does |

"Written" means the operating system has it. The broker makes sure it's on the disk itself every half second. So:

- **The broker crashes, or you kill it:** nothing it confirmed is lost.
- **The computer loses power or crashes:** the last half second may be lost.

By hand, `--fsync-on-ack` makes `acks=all` wait for the disk, and `--fsync-interval` changes the half second. For a laptop the defaults are right.

After a clean stop the broker starts at once. After a crash it checks the end of each partition and cuts off a message that was only half written.

If a write to the disk fails, that partition goes **offline** and answers with an error until the broker starts again. The console's Home says so, and in a project so does the block.

## Transactions

Transactions work, with the settings you know: `transactional.id`, `read_committed`, and offsets committed as part of one. So do idempotent producers, which is what `enable.idempotence` turns on.

A transaction may be open for up to 15 minutes. While one is open, readers with `read_committed` stop just before it. When a consumer seems stuck, look at the topic in the console: it shows open transactions, who has them, and which messages they hold back. The **Producers** tab lists every producer that has a number.

One difference: after a restart, the broker remembers a producer's last messages from the most recent 16 MB of a partition. A retry of something older than that could be written twice. You'd need more than 16 MB between a message and its retry to meet it.

## Remove messages

| To | Do |
|---|---|
| Empty one topic | **Empty** on its page in the console. The topic, its settings and the groups stay. |
| Remove messages up to an offset | The topic's **Partitions** page |
| Delete a topic | **Delete topic** on its page. A topic in `doze.hcl` comes back, empty, at the next start. |
| Empty all, or start over | The console's **Data** page. You type what it does before it does it. |

Offsets go on from where they were after emptying. They don't begin at 0 again.

In a project, `doze reset kafka` starts the broker over. By hand, `doze-broker data` does the same from a terminal: [Stop, start again, clean up](/docs/kafka/alone/#stop-start-again-clean-up).

## Where it's all kept

In the data folder: a folder for each partition with its segments, and one small database, `meta.redb`, for everything else. Groups' offsets, transactions and schemas are in that database, not in hidden topics. So your topic list has only your topics, and tools that read `__consumer_offsets` directly find nothing.

---
title: Consumer groups
lead: How consumers share a topic, how to see how far behind they are, how to read something again, and why a group stops for a moment.
---

A consumer that belongs to a group reads its share of the topic and remembers its place. Start a second one with the same group name, and the two split the partitions. If one goes away, the other takes over its share.

```text
  topic "orders.placed"        group "warehouse"
     partition 0  ───────────▶  consumer 1
     partition 1  ───────────▶  consumer 1
     partition 2  ───────────▶  consumer 2

                               group "mailer"
     partitions 0, 1, 2  ────▶  consumer 1
```

Groups don't know about each other. `warehouse` and `mailer` both get every message.

One partition goes to one consumer of a group. With three partitions, a fourth consumer has nothing to do.

## Make one

You don't. A group exists as soon as a consumer uses its name:

```sh
$ kcat -b 127.0.0.1:9092 -X auto.offset.reset=earliest -e -q \
    -f '%k is packed\n' -G warehouse orders.placed
ord-48210 is packed
ord-48211 is packed
```

Run it again, and it prints nothing. The group's place was saved.

## Where a new group starts

A group that has never read a topic has no place in it. The client decides, with `auto.offset.reset`:

| Value | Starts |
|---|---|
| `latest` | With messages that arrive from now on. The default in most clients. |
| `earliest` | With the oldest message there is |

> "My consumer doesn't get anything" is nearly always this. The messages were sent before the group existed. Use `earliest` while you develop. In kafkajs it's `fromBeginning: true`.

It only counts the first time. Once the group has a place, that's where it goes on.

## See how far it is

The console's **Groups** page lists every group with its state, its members and its lag. Lag is how many messages are still to be finished. Open a group for four views:

| Tab | Answers |
|---|---|
| **Members** | Who's in it, and who has which partition |
| **Lag** | How far behind each partition is, and when saved places expire |
| **Story** | Each time the group was shared out again, and what caused it |
| **Wire** | The requests of this group only |

A lag that goes up and down is a group at work. A lag that only grows means that the consumers are too slow, or stuck on a message, or not running. A lag that stands still with members present often means that your code reads but never commits.

In a project, the doze app shows the lag of each group as well.

## Read something again

You fixed a bug, and want the group to go through yesterday's orders once more. Stop its consumers, because Kafka doesn't let you move a group that's reading. Then, in the console, open the group and press **Reset offsets**. You can move it to:

- the first message, or the end
- a time
- an offset
- some messages back, or forward

It shows where each partition would move before you agree. Start the consumers again and they go on from there.

Kafka's own script does the same:

```sh
$ kafka-consumer-groups.sh --bootstrap-server 127.0.0.1:9092 \
    --group warehouse --topic orders.placed \
    --reset-offsets --to-earliest --execute
```

**Delete offsets** makes the group forget its place in a topic, so it starts there like a new one. **Delete group** forgets the group. Both need it to have no members.

## Why a group stops for a moment

When a consumer joins, leaves or falls silent, the partitions are shared out again. That's a rebalance. With the usual protocol, all of the group's consumers pause while it lasts.

One at a start or a deploy is normal. Again and again is not, and the **Story** tab tells you why, in words. The common causes:

| The story says | Usually |
|---|---|
| Member joined | You started one, or one came back |
| Member left | You stopped one. Or it took longer over a batch than `max.poll.interval.ms` allows, and its client took it out. |
| Session expired | It sent no sign of life in time: it crashed, or it stood in a debugger |
| Topic changed | Partitions were added |

If the same member expires and comes back three times within ten minutes, the console says that the group is flapping. Fetch fewer messages at a time, make the work quicker, or raise the limits in the client.

A breakpoint counts as silence. While you debug a consumer, give it a long `session.timeout.ms` and `max.poll.interval.ms`.

To try a rebalance on purpose, use [the Lab](/docs/kafka/the-lab/).

## When the broker stops

A group's saved places are kept. Its members aren't: after the broker wakes or restarts, each consumer is told to join again, which clients do by themselves. You see one rebalance.

A group with no members keeps its places for seven days. Then they go, and it starts like a new one. By hand, `--offsets-retention` changes that; `0` means for ever.

## The newer kinds of group

With `version = 4` there are three more besides the classic one. Older versions of Kafka don't have them, and neither does the broker when it behaves like one.

**The new consumer protocol.** The broker shares out the partitions instead of one of the consumers, and only those that change hands pause. In Java, turn it on with `group.protocol=consumer`. A classic group changes over by itself when a new-style member joins.

**Share groups.** Several consumers read the same partition, and each message is confirmed by itself, as in a job queue. In Java it's `KafkaShareConsumer`.

**Streams groups**, for Kafka Streams with `group.protocol=streams`.

The console shows all of them on the same page.

### Settings of a share group

A share group has settings of its own, kept by the broker. Change them with Kafka's script:

```sh
$ kafka-configs.sh --bootstrap-server 127.0.0.1:9092 --alter \
    --entity-type groups --entity-name packers \
    --add-config share.auto.offset.reset=earliest
```

| Setting | Default | |
|---|---|---|
| `share.auto.offset.reset` | `latest` | Where it starts, as above |
| `share.record.lock.duration.ms` | `30000` | How long a consumer has for a message before another gets it |
| `share.delivery.count.limit` | `5` | How often a message is tried |
| `share.partition.max.record.locks` | `2000` | How many messages of a partition may be out at once |
| `share.isolation.level` | `read_uncommitted` | |
| `share.session.timeout.ms` | `45000` | How long a member may be silent |
| `share.heartbeat.interval.ms` | `5000` | |

A Streams group has its own as well, all beginning with `streams.`. Kafka's settings beginning with `consumer.`, and the ones that send failed messages to another topic, aren't kept here: setting one is refused, by name.

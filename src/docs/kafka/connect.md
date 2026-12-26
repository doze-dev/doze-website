---
title: Connect a client
lead: Any Kafka library works. Give it the broker's address, and change nothing else.
---

In a doze project the address comes from the file, in a variable:

```hcl
stack = "market"

module kafka "kafka" {
  version = 4
}

app "orders" {
  run = "bun src/index.ts"
  env = { KAFKA_BROKERS = module.kafka.address }
}
```

When you run the broker yourself, it's `127.0.0.1:9092`. The examples below read `KAFKA_BROKERS`, so they work for both, and in production as well.

The console has these lines too, with the right address already in them: press Ctrl-K or ⌘K and type **Connect an app**.

## JavaScript and TypeScript

With [kafkajs](https://kafka.js.org), in Node or Bun:

```ts
import { Kafka } from "kafkajs";

const kafka = new Kafka({
  clientId: "orders",
  brokers: [process.env.KAFKA_BROKERS!],
});

const producer = kafka.producer();
await producer.connect();
await producer.send({
  topic: "orders.placed",
  messages: [
    { key: "ord-48210", value: JSON.stringify({ total: 8.95 }) },
  ],
});

const consumer = kafka.consumer({ groupId: "warehouse" });
await consumer.connect();
await consumer.subscribe({
  topics: ["orders.placed"],
  fromBeginning: true,
});
await consumer.run({
  eachMessage: async ({ message }) => {
    console.log(String(message.key), String(message.value));
  },
});
```

## Go

With [franz-go](https://github.com/twmb/franz-go):

```go
client, err := kgo.NewClient(
	kgo.SeedBrokers(os.Getenv("KAFKA_BROKERS")),
	kgo.ClientID("warehouse"),
	kgo.ConsumerGroup("warehouse"),
	kgo.ConsumeTopics("orders.placed"),
)
```

With [sarama](https://github.com/IBM/sarama):

```go
cfg := sarama.NewConfig()
cfg.ClientID = "orders"
brokers := []string{os.Getenv("KAFKA_BROKERS")}
client, err := sarama.NewClient(brokers, cfg)
```

## Java, Kotlin, Scala

```java
Properties p = new Properties();
p.put("bootstrap.servers", System.getenv("KAFKA_BROKERS"));
p.put("client.id", "warehouse");
p.put("group.id", "warehouse");
p.put("auto.offset.reset", "earliest");
```

Add serializers as you always do. In Spring Boot, set `spring.kafka.bootstrap-servers=${KAFKA_BROKERS}`. Kafka Streams takes the same address.

## Python

With [confluent-kafka](https://github.com/confluentinc/confluent-kafka-python):

```python
import os
from confluent_kafka import Consumer

consumer = Consumer({
    "bootstrap.servers": os.environ["KAFKA_BROKERS"],
    "client.id": "warehouse",
    "group.id": "warehouse",
    "auto.offset.reset": "earliest",
})
consumer.subscribe(["orders.placed"])
```

## C, C++, Rust, .NET, Ruby, PHP

Most libraries in these languages are built on librdkafka and take its settings:

```properties
bootstrap.servers=127.0.0.1:9092
client.id=fulfilment
```

## From a terminal

`kcat` is the quickest:

```sh
$ kcat -b 127.0.0.1:9092 -L                   # what's there
$ kcat -b 127.0.0.1:9092 -t orders.placed -C  # read, and follow
$ echo hello | kcat -b 127.0.0.1:9092 -t orders.placed -P
```

Kafka's own scripts work as well, if you have them:

```sh
$ kafka-topics.sh --bootstrap-server 127.0.0.1:9092 \
    --create --topic orders.placed --partitions 3
$ kafka-console-consumer.sh --bootstrap-server 127.0.0.1:9092 \
    --topic orders.placed --from-beginning
```

## Give each program a name

`client.id` costs one line and pays back the first time something is odd. The console shows it next to every request, and the Lab can pick on one program by it. Without it, all your services look alike.

## What's different on a laptop

Nothing needs changing. These are good to know:

- **Replicas.** Ask for three and you get a topic with one, not an error. So Kafka Connect, and code written for a cluster, run as they are.
- **New groups start quickly.** A new group's first consumer gets its work after a fifth of a second. Kafka waits three seconds.
- **Topics appear by themselves** unless you turned that off. [Topics and messages](/docs/kafka/topics-and-messages/#make-a-topic).
- **`acks=all`** is answered once the message is written, as one Kafka broker does. [When a message is safe](/docs/kafka/topics-and-messages/#when-a-message-is-safe).

## From a container

In a doze project, the same address works inside containers. By hand, the broker has to be told which address to give out: [Clients in containers](/docs/kafka/alone/#clients-in-containers-or-on-another-computer).

## With a login

If the broker asks for one, configure the client as for any other Kafka: [Sign-in and TLS](/docs/kafka/sign-in-and-tls/#the-clients-side).

## Old clients, old brokers

Very old clients speak an older form of the protocol. If yours is refused, or production runs an older Kafka, have the broker behave like that one: `version = 2` in the block, or `--kafka-version 2` by hand. [Every setting](/docs/kafka/settings/#which-kafka-it-behaves-as).

## Which clients were tested

These run against the broker for each of its releases:

- Java: kafka-clients 4.4 and 2.8, and Kafka Streams 4.4
- Go: franz-go, sarama and kafka-go
- C: librdkafka, with kcat and with a program that uses transactions
- Old ones: librdkafka in its compatibility modes for 0.8 to 0.10, and the scripts of Kafka 1.1

Others speak the same protocol and should work. If one doesn't, [tell us](/docs/help/report-a-problem/), with the client's name and version.

## It connects, and then nothing

Nearly always, the second address. The client reached the broker, was told to go on at another address, and can't get there. `kcat -b <address> -L` shows it: compare the address you gave with the one after `broker 1 at`. If they differ, set [the advertised address](/docs/kafka/settings/#where-it-listens).

The console's **Live** page tells you the rest. If your program isn't on it, it never got through. If it is, you see each question and each answer.

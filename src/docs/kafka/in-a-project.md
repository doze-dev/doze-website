---
title: Kafka in a project
lead: Add one block to doze.hcl, list your topics in it, and hand the address to your code. The topics are there before your code starts.
---

## Add it

Put a `module kafka` block in `doze.hcl`. `module kafka "kafka" {}` is enough to have a broker. This one is for a shop, with its topics and two programs that use them:

```hcl
stack = "market"

module kafka "kafka" {
  version            = 4
  auto_create_topics = false
  retention          = "7d"

  topic "orders.placed" {
    partitions = 3
  }

  topic "payments.settled" {
    partitions = 3
  }

  topic "products" {
    config = { "cleanup.policy" = "compact" }
  }
}

app "orders" {
  run  = "bun src/index.ts"
  dir  = "services/orders"
  port = 8003
  env  = { KAFKA_BROKERS = module.kafka.address }
}

app "warehouse" {
  run = "bun src/index.ts"
  dir = "services/warehouse"
  env = { KAFKA_BROKERS = module.kafka.address }
}
```

Then `doze up`. The first time, doze downloads the broker, checks its signature and writes the exact release to `doze.lock`.

`module kafka` says which module; the name after it is yours. `version = 4` means "behave like Kafka 4". `module.kafka.address` is the broker's host and port, here `kafka.market.doze:9092`, and your code reads it from `KAFKA_BROKERS`. Mentioning it also tells doze that the broker starts first.

`doze init` writes this block by itself when it finds a Kafka library in a Go or npm project, a Kafka image in your compose file, or a variable such as `KAFKA_BROKERS`.

Every setting of the block is on [the module's page](/registry/doze/kafka/), and `topic` has [a page of its own](/registry/doze/kafka/topic/).

## Say your topics

By default the broker makes a topic the first time somebody uses its name. That's handy for a try-out, and a trap in a project: a misspelt name becomes a new, empty topic, and you wonder where the messages went.

So write the topics down and set `auto_create_topics = false`. The file then says what your services agree on, and a wrong name is an error.

Each time the broker starts, doze compares it with the file:

| In the file | What happens |
|---|---|
| A topic that isn't there | It's made |
| More partitions than it has | They're added |
| Fewer partitions than it has | Nothing. Kafka can't remove partitions. The log says so. |
| A setting that differs | It's set to what the file says |
| A topic you took out | Nothing. It stays, with its messages. |

Nothing is deleted because a line went missing. To delete a topic, use the console.

Names have 1 to 249 letters, digits, `.`, `_` and `-`. If you misspell a setting's name in `config`, doze refuses it before anything starts, and suggests the one you probably meant.

## Programs that only read

> A program that only reads from Kafka needs `sleep = "never"`, or no `port`.

doze puts an app with a port to sleep after two quiet minutes, and wakes it when somebody connects to it. But nobody connects to a consumer. It's the consumer that connects to the broker. Once asleep, it would stay asleep while messages pile up.

- **No port at all**, like `warehouse` above: doze runs it until you stop it.
- **A port as well**, for a health page or an API: say so.

```hcl
app "fulfilment" {
  run   = "bun src/index.ts"
  port  = 8005
  sleep = "never"
}
```

The broker itself sleeps too, when no client has a connection. As long as one consumer runs, it's connected, so the broker stays awake. That's right: it's in use. `doze why kafka` names who holds it.

After a wake or a restart, the messages and each group's place are where they were. Consumers that were connected join their group again by themselves.

## Look inside

```sh
$ doze open --console kafka
```

That opens the console in your browser, at `http://kafka.market.doze`. It has messages, groups, schemas, live requests and [the Lab](/docs/kafka/the-lab/).

The doze app shows the broker as well: its topics and groups side by side, new messages as they come, a form to send one, and a form to make a topic. Its Browse tab goes through topics, partitions and messages, newest first.

From a terminal, `doze connect` opens `kcat` on the broker if you have it, and lists what's there:

```sh
$ doze connect kafka
```

## The schema registry

It runs beside the broker, on a name of its own: `registry.` in front of the broker's.

```hcl
stack = "market"

module kafka "kafka" {
  version = 4
}

app "orders" {
  run = "bun src/index.ts"
  env = {
    KAFKA_BROKERS       = module.kafka.address
    SCHEMA_REGISTRY_URL = "http://registry.kafka.market.doze"
  }
}
```

[Schemas](/docs/kafka/schemas/) has the rest.

## From a container

A container of your project uses the same address, `module.kafka.address`.

This works because of names. A Kafka client connects to the address you give it, and the broker answers "talk to me at this address from now on". Both are `kafka.market.doze`, which means the same inside a container and outside. If you turn names off, the broker is on `127.0.0.1`, which inside a container is the container itself. doze warns you when a container reads the address then. On Linux, containers can't reach other blocks of the project yet: [Networking](/docs/containers/networking/#containers-in-a-doze-project).

More about names: [Names and addresses](/docs/idea/names/).

## Keep messages, or start over

Messages are in the project's data and survive sleeping, restarts and `doze down`. Without `retention`, they're kept for ever. A week is plenty for most projects.

If `retention` or `retention_bytes` is in the file, the file decides. Somebody may change it in the console while the broker runs, and the next start puts it back. Leave it out, and what you set in the console stays.

To empty one topic, open it in the console and press **Empty**. To start the whole broker over, topics, groups, schemas and all:

```sh
$ doze reset kafka
```

It asks first. The topics from the file are made again at the next start.

## What the block can't set

Sign-in, users, permissions, TLS, quotas, the broker's largest message size and schemas can't be written in `doze.hcl`. Permissions, quotas and some limits can be changed in the console and are kept with the data. For sign-in and TLS, [run the broker by itself](/docs/kafka/sign-in-and-tls/).

## If something goes wrong

- **"This server does not host this topic-partition"**, or "unknown topic": the topic isn't in the file, and `auto_create_topics` is off. Check the spelling.
- **A consumer gets nothing.** It may start at the end of the topic, which is what most libraries do for a new group. Send a new message, or start [from the beginning](/docs/kafka/groups/#where-a-new-group-starts).
- **"1 partition is offline"** on the block: a write to the disk failed, and the broker won't trust that partition until it starts again. Check the disk's free space, then restart it.
- **Anything else**: `doze logs kafka`, and the console's **Live** page, which shows what your client asked and what it was told.

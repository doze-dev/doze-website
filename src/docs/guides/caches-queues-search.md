---
title: Caches, queues and search
lead: Which one to take, how your code reaches it, and what sleeping means for each of them.
---

Nearly all of these have a [recipe](/recipes/): a block to copy into `doze.hcl`, and the line for your app. The blocks for Kafka and AWS are further down. This page helps you choose, and has what's worth knowing once it runs.

## Which one

| You want | Take |
|---|---|
| a cache, sessions, or a job library that needs Redis | [Valkey](/recipes/valkey/) or [Redis](/recipes/redis/), whichever your servers have |
| a cache and nothing else, for code that uses Memcached | [Memcached](/recipes/memcached/) |
| Redis commands, with more data than you want in memory | [Kvrocks](/recipes/kvrocks/) |
| a queue of work, for code that speaks AMQP | [RabbitMQ](/recipes/rabbitmq/) |
| quick messages between programs, kept if you like | [NATS](/recipes/nats/) |
| topics that many programs read, each at its own pace | [Kafka](#kafka) |
| SQS, SNS, S3 and the rest of AWS | [the `aws` module](#sqs-sns-and-other-aws-services) |
| search in an app or a shop | [Meilisearch](/recipes/meilisearch/) |
| search through documents and logs, with a full query language | [OpenSearch](/recipes/opensearch/) |
| work in many steps that carries on after a crash | [Temporal](/recipes/temporal/) |

The address goes into your app's `env`, under the name your code reads. For a cache:

```hcl
app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    REDIS_URL = container.cache.url
  }
}
```

That gives your code the address, and has the cache ready before your app starts.

## What sleeping does to each

| | While it sleeps |
|---|---|
| Valkey, Redis | The keys are on the volume, and are read again when it wakes. A key whose time ran out in between is gone |
| Memcached | It keeps nothing on disk, so a sleep would empty it. Its recipe says `sleep = "never"`. You can take that out if an empty cache is fine |
| Kvrocks | The data is on disk all the time |
| RabbitMQ | A message stays if its queue is durable and the message is persistent, as in production |
| NATS | What JetStream keeps stays. Other messages only go to programs that are connected at that moment |
| Kafka and AWS | What they keep is on disk, and stays |
| Meilisearch, OpenSearch | The documents and indexes stay |
| Temporal | The workflows stay. A timer that falls due waits until it wakes |

Client libraries keep a connection open for as long as your app runs, so a cache is awake while the app is. When the app sleeps, the cache follows.

## Valkey and Redis

Every Redis client works with both, and the two recipes differ only in the image and the name of the command in `ready`.

**A password or a memory limit** goes in through `command`. Add it to the recipe's block, and put the password in the `url` too:

```hcl
url = "redis://:app@$HOST:$PORT/0"

command = [
  "valkey-server",
  "--requirepass", "app",
  "--maxmemory", "100mb",
  "--maxmemory-policy", "allkeys-lru",
]
```

For Redis, the first word is `redis-server`. When the memory is full, `allkeys-lru` throws out the keys that were used least recently.

**Two apps, one cache.** The number at the end of the address is the database, `/0` to `/15`. Give each app its own.

**To look inside**, `doze connect cache` opens a prompt. `doze connect cache <<< FLUSHALL` empties it.

## RabbitMQ

Its web page shows the queues and what waits in them, and [the recipe](/recipes/rabbitmq/) says how to open it. For a quick look, the command line does too:

```sh
doze containers exec shop-rabbitmq rabbitmqctl list_queues
```

`shop-rabbitmq` is the project's name and the block's name.

## Kafka

Kafka is a module: a broker made for doze that speaks Kafka's protocol, so your Kafka client connects to it as usual.

```hcl
module kafka "events" {
  version = 4

  topic "orders.placed" {
    partitions = 3
  }
}

app "payments" {
  run   = "node worker.js"
  ready = log("consuming")

  env = {
    KAFKA_BOOTSTRAP_SERVERS = module.events.address
  }
}
```

Declaring topics is optional. It means they're there, with the right number of partitions, before anybody writes. [doze-broker in a project](/docs/kafka/in-a-project/) goes on from here, and the block's settings are [in the registry](/registry/doze/kafka/).

If you need Apache Kafka itself, run its image as a container. A Kafka broker tells its clients where to connect, so it has to know its own address: set `KAFKA_ADVERTISED_LISTENERS` to `PLAINTEXT://kafka.shop.doze:9092`, for a block called `kafka` in `shop`.

## SQS, SNS and other AWS services

One block has them all, behind one address:

```hcl
module aws "local" {
  bucket "product-images" {}

  queue "pick-lists" {
    dlq          = "auto"
    max_receives = 5
  }
}

app "fulfilment" {
  run = "node worker.js"

  env = env_of(module.local)
}
```

`env_of` gives the app all that an AWS SDK looks for: the address, a region and a pair of made-up keys. Start with [doze-cloud in a project](/docs/aws/in-a-project/). This is also the answer when you need **object storage**: it's S3, with a console to look at your files.

## Search

[Meilisearch](/recipes/meilisearch/) is small and starts in a moment. It's made for people typing into a search box, and forgives their typing mistakes.

[OpenSearch](/recipes/opensearch/) answers many more kinds of question, and is a much larger program. It takes a while to start, and more than a gigabyte of memory while it's up. So sleeping helps, and the longer `sleep` in its recipe saves you from waiting for it too often. If your servers run it, use it here too: the two have different query languages.

To search by meaning and not by words, there's [Qdrant](/recipes/qdrant/).

## Queues and sleep

A queue wakes when somebody connects to it. It doesn't wake the program that should read from it.

```text
 api ──▶ queue ◀── worker

 api asleep?     a request wakes it
 queue asleep?   the api or the worker connecting wakes it
 worker asleep?  nothing would wake it, so it doesn't sleep
```

So a worker without a port stays up, and its open connection holds the queue up. That's right while you work on it, and a waste when you don't. `doze off worker` stops it until `doze on worker`, and the queue can then sleep. There's more under [Workers with no port](/docs/guides/run-your-code/#workers-with-no-port).

The same goes for a Temporal worker. It asks for work all the time, so it and Temporal both stay awake while it runs.

## Anything else

Any image runs as a container. Look for the folder it keeps data in and give it a `volume`; look for a health check and put it in `ready`. [Any other database](/docs/guides/databases/#any-other-database) goes through it step by step, and it's the same for everything else.

---
title: Caches, queues and search
lead: Blocks for Valkey, Redis, RabbitMQ, NATS, Kafka, search engines and more, with what sleeping means for each of them.
---

Each of these is one command. The name of the block and the line for your app are printed with it:

```sh
$ doze add valkey
→ container "cache"
  …
  use it from an app:  REDIS_URL = container.cache.url

✓ added to doze.hcl — doze lint · doze up
```

| You want | `doze add` | In your app |
|---|---|---|
| a cache | `valkey`, `redis`, `memcached` | `container.cache.url`, `container.memcached.url` |
| Redis commands with the data on disk | `kvrocks` | `container.store.url` |
| a queue | `rabbitmq`, `nats` | `container.rabbitmq.url`, `container.nats.url` |
| Kafka | `kafka` | `module.events.address` |
| SQS, SNS, S3 and the rest of AWS | `aws` | `module.local.url` |
| search | `meilisearch`, `opensearch` | `container.meilisearch.url`, `container.opensearch.url` |
| long-running workflows | `temporal` | `container.temporal.address` |

`doze add --dry-run nats` shows a block without writing it.

## Valkey and Redis

```hcl
container "cache" {
  image = "valkey/valkey:9"
  port  = 6379
  ready = exec("valkey-cli ping | grep -qE 'PONG|NOAUTH'")
  url   = "redis://$HOST:$PORT"

  volume "data" {
    path = "/data"
  }
}

app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    REDIS_URL = container.cache.url
  }
}
```

For Redis itself, change two words: `image = "redis:8"` and `redis-cli` in `ready`. Every Redis client works with both.

**What sleeping does.** Valkey and Redis write their data to the volume when they're stopped, and read it when they start. So a cache that slept still has its keys. A key with a time limit keeps to the clock: if its time passed during the sleep, it's gone.

**What to watch for.** Client libraries keep a connection open for as long as your app runs, so the cache is awake while the app is. When the app sleeps, the cache follows.

Set a size or a password through `command`:

```hcl
container "cache" {
  image = "valkey/valkey:9"
  port  = 6379
  ready = exec("valkey-cli ping | grep -qE 'PONG|NOAUTH'")
  url   = "redis://:app@$HOST:$PORT/0"

  command = [
    "valkey-server",
    "--requirepass", "app",
    "--maxmemory", "100mb",
    "--maxmemory-policy", "allkeys-lru",
  ]

  volume "data" {
    path = "/data"
  }
}
```

The number at the end of the `url` is the database, `/0` to `/15`. Two apps can use one cache with a number each. `doze connect cache` opens a prompt; `doze connect cache <<< FLUSHALL` empties it.

## Memcached

```hcl
container "memcached" {
  image = "memcached:1.6"
  port  = 11211
  ready = tcp()
  url   = "memcached://$HOST:$PORT"
  sleep = "never"
}
```

Memcached keeps everything in memory, so each sleep would empty it. That's allowed for a cache, and `sleep = "never"` is there if you'd rather it didn't happen. Most clients want `container.memcached.address`, the host and port with nothing in front.

## Kvrocks

Kvrocks answers Redis commands and keeps its data on disk, for when there's more of it than you want in memory. `doze add kvrocks` writes the block; your Redis client doesn't notice the difference.

## RabbitMQ

```hcl
container "rabbitmq" {
  image = "rabbitmq:4-management"
  port  = 5672
  ready = tcp()
  url   = "amqp://app:app@$HOST:$PORT"

  port "web" {
    port = 15672
  }

  env = {
    RABBITMQ_NODENAME     = "rabbit@localhost"
    RABBITMQ_DEFAULT_USER = "app"
    RABBITMQ_DEFAULT_PASS = "app"
  }

  volume "data" {
    path = "/var/lib/rabbitmq"
  }
}

app "worker" {
  run = "node worker.js"

  env = {
    AMQP_URL = container.rabbitmq.url
  }
}
```

- Keep the `RABBITMQ_NODENAME` line. RabbitMQ files its data under that name, and without the line a container made again would start with empty queues.
- Messages survive a sleep if the queue is durable and the message is persistent, as in production.
- The user and password are read [once, at the first start](/docs/guides/databases/#the-user-and-password-are-read-once).

RabbitMQ takes messages on 5672, and has a page to manage it on 15672. The block [`port "web"`](/docs/reference/doze-hcl/#more-ports) is for the page. Open it at `http://rabbitmq.shop.doze`, or with `doze open --console rabbitmq`, and sign in as `app` with `app`. Only the images with `management` in their tag have it.

For a quick look, the command line does too:

```sh
doze containers exec shop-rabbitmq rabbitmqctl list_queues
```

`shop-rabbitmq` is the project's name and the block's name.

## NATS

```hcl
container "nats" {
  image   = "nats:2"
  port    = 4222
  command = ["-js", "-sd", "/data"]
  ready   = tcp()
  url     = "nats://$HOST:$PORT"

  volume "data" {
    path = "/data"
  }
}
```

`-js` turns on JetStream, which keeps messages, and `-sd` puts them on the volume. Without JetStream, NATS hands a message to whoever is connected and forgets it, so there's nothing to keep.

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

Meilisearch is small and starts in a moment:

```hcl
container "meilisearch" {
  image = "getmeili/meilisearch:v1.60"
  port  = 7700
  ready = http("/health")

  volume "data" {
    path = "/meili_data"
  }
}

app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    MEILISEARCH_URL = container.meilisearch.url
  }
}
```

It opens in a browser too, at `http://meilisearch.shop.doze`, with a page to try searches. To use a key, add `env = { MEILI_MASTER_KEY = "a-long-dev-key-1234" }`.

OpenSearch is a much larger program:

```hcl
container "opensearch" {
  image         = "opensearchproject/opensearch:3"
  port          = 9200
  ready_timeout = "2m"
  sleep         = "15m"

  ready = http("/_cluster/health?wait_for_status=yellow&timeout=1s")

  env = {
    "discovery.type"        = "single-node"
    DISABLE_SECURITY_PLUGIN = "true"
    OPENSEARCH_JAVA_OPTS    = "-Xms512m -Xmx512m"
  }

  volume "data" {
    path = "/usr/share/opensearch/data"
  }
}
```

It takes a while to start and a good part of a gigabyte while it's up, so sleeping helps, and a longer `sleep` saves you from waiting for it too often. `OPENSEARCH_JAVA_OPTS` is the most its Java part may take.

## Temporal

`doze add temporal` runs Temporal's development server, with its data on a volume:

```hcl
container "temporal" {
  image = "temporalio/temporal:1.11.0"
  port  = 7233
  ready = exec("temporal operator cluster health")
  url   = "grpc://$HOST:$PORT"

  command = [
    "server", "start-dev", "--ip", "0.0.0.0",
    "--db-filename", "/home/temporal/temporal.db",
  ]

  port "web" {
    port = 8233
  }

  volume "data" {
    path = "/home/temporal"
  }
}
```

Workers and clients use `container.temporal.address`. Its web page is at `http://temporal.shop.doze`.

A Temporal worker asks for work all the time, so both stay awake while it runs.

## Queues and sleep

A queue wakes when somebody connects to it. It doesn't wake the program that should read from it.

```text
 api ──▶ queue ◀── worker

 api asleep?     a request wakes it
 queue asleep?   the api or the worker connecting wakes it
 worker asleep?  nothing would wake it, so it doesn't sleep
```

So a worker without a port stays up, and its open connection holds the queue up. That's right while you work on it, and a waste when you don't. `doze off worker` stops it until `doze on worker`, and the queue can then sleep. There's more under [Workers with no port](/docs/guides/run-your-code/#workers-with-no-port).

## Anything else

Any image runs. `doze add <image> <name> --port <n>` writes the start of a block. Look for the folder it keeps data in and give it a `volume`; look for a health check and put it in `ready`. [Databases](/docs/guides/databases/#any-other-database) goes through it step by step.

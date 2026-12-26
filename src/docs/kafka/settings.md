---
title: Every setting
lead: All the options of the broker, what each does, and which ones you can set from a doze project.
---

There are three places to set things, for three kinds of settings:

| Where | What |
|---|---|
| `doze.hcl` | A project's broker: version, topics, retention. [The module's page](/registry/doze/kafka/) has each setting. |
| The command line | Everything on this page, when you run `doze-broker` yourself |
| While it runs | A topic's settings, a few of the broker's, permissions and quotas. In the console, or with Kafka's own tools. |

In a doze project, doze writes the command line for you. This is what the block turns into:

| In the block | On the command line |
|---|---|
| `version` | `--kafka-version` |
| `port` | `--listen`, `--advertised-host`, `--advertised-port` |
| `auto_create_topics` | `--auto-create-topics` |
| `default_partitions` | `--default-partitions` |
| `retention` | `--retention-ms` |
| `retention_bytes` | `--retention-bytes` |

The other options have no place in the block.

An option takes its value after a space or `=`. The yes-or-no ones need the `=`: `--lab=false`. Times are written with a unit, as in `500ms`, `15s`, `5m` or `168h`. `doze-broker --help` prints this list for the version you have.

## Where it listens

| Option | Default | |
|---|---|---|
| `--listen` | `127.0.0.1:9092` | Where clients connect. Port `0` takes any free one. |
| `--advertised-host` | the same host | The host that clients are told to use after they've connected |
| `--advertised-port` | the same port | And the port |

Set the advertised address when clients reach the broker by another name: [Clients in containers](/docs/kafka/alone/#clients-in-containers-or-on-another-computer). If it listens on all addresses, it gives out `localhost` unless you say otherwise.

## Data

| Option | Default | |
|---|---|---|
| `--data-dir` | `./data` | Where everything is kept. One broker to a folder. |
| `--retention-ms` | `0`, no limit | How old messages may get, in milliseconds |
| `--retention-bytes` | `0`, no limit | How large a partition may get |
| `--log-retention-check-interval` | `5m` | How often it looks for old ones |
| `--segment-bytes` | 128 MB | When a partition starts a new file |
| `--log-cleaner-enable` | `true` | Whether compacted topics are cleaned |
| `--log-cleaner-interval` | `15s` | How often it looks at them |
| `--fsync-interval` | `500ms` | How soon after a write it's put on the disk. `0` means at once. |
| `--fsync-on-ack` | `false` | Whether `acks=all` waits for the disk |
| `--index-interval-bytes` | `4096` | How densely a file is indexed |
| `--max-open-partitions` | `512` | How many partitions have their files open at once. The others are opened when somebody asks. `0` is no limit. |

What the retention and disk settings mean for your messages is in [Topics and messages](/docs/kafka/topics-and-messages/).

## Topics and groups

| Option | Default | |
|---|---|---|
| `--auto-create-topics` | `true` | Whether an unknown topic is made when somebody uses it |
| `--default-partitions` | `1` | How many partitions it gets then |
| `--max-partitions` | `1000` | The most a topic may have |
| `--message-max-bytes` | about 1 MB | The largest batch, unless the topic says otherwise |
| `--group-initial-rebalance-delay` | `200ms` | How long a new classic group waits for more members. Kafka waits 3 seconds. |
| `--consumer-session-timeout` | `45s` | How long a member of a new-style group may be silent |
| `--offsets-retention` | `168h` | How long the places of a group without members are kept. `0` means for ever. |

## Which Kafka it behaves as

| `--kafka-version`, or `version` | Behaves like |
|---|---|
| `4` (the default) | Kafka 4.4 |
| `3` | Kafka 3.9 |
| `2` | Kafka 2.8 |
| `1` | Kafka 1.1 |

Choose the one production has, and you find out on your laptop that a feature isn't there. The broker offers exactly the requests that release offers. The main steps:

- The new consumer protocol, share groups and Streams groups need `4`.
- `4` refuses producers from before Kafka 0.11, as Kafka 4 does. `1` to `3` take them.
- Transactions use the newer, safer protocol with `4`.

It's always a whole number. `version = "3.7"` is refused.

| Option | Default | |
|---|---|---|
| `--client-telemetry` | `true` | Take the measurements that newer clients send about themselves |
| `--unstable-api-versions` | `false` | Also offer what Kafka calls unstable |
| `--transaction-two-phase-commit` | `false` | Two-phase commit, which needs the one above |

## Sign-in, permissions and TLS

| Option | Default | |
|---|---|---|
| `--sasl-mechanisms` | none | `PLAIN`, `SCRAM-SHA-256`, `SCRAM-SHA-512`, with commas between |
| `--sasl-users-file` | none | A file with `name:password` lines |
| `--sasl-user` | none | One `name:password`; can be repeated |
| `--sasl-failed-login-delay` | `100ms` | The pause after a wrong password, up to `10s` |
| `--acl-default` | `allow` | What happens when no ACL says anything: `allow` or `deny` |
| `--acl-super-user` | none | Somebody who may do everything, as `User:admin`; can be repeated |
| `--tls-cert`, `--tls-key` | none | The certificate and its key. Build from source only. |
| `--delegation-token-secret-key` | none | Turns delegation tokens on |
| `--delegation-token-expiry-time` | `24h` | How long one lasts without renewal |
| `--delegation-token-max-lifetime` | `168h` | And with |
| `--delegation-token-expiry-check-interval` | `1h` | How often old ones are cleared away |

[Sign-in and TLS](/docs/kafka/sign-in-and-tls/) shows them at work.

## The console, the Lab and the registry

These are in the build from source. [The download](/docs/kafka/alone/#two-builds) takes them, warns, and goes on without.

| Option | Default | |
|---|---|---|
| `--console` | `true` | |
| `--console-addr` | `127.0.0.1:9093` | It doesn't follow `--listen` |
| `--console-prefix` | `/` | The path it's served under, for a proxy in front |
| `--console-allow-host` | none | Names it answers to besides `localhost`. `*` is any. |
| `--console-unprotected` | off | Serve it to the network although the broker is protected |
| `--lab` | `true` | Off by itself when the console is on the network |
| `--schema-registry` | `true` | |
| `--schema-registry-addr` | `127.0.0.1:8081` | |
| `--schema-registry-tls` | `true` | Use the broker's certificate, when it has one |

## Logs and threads

| Option | Default | |
|---|---|---|
| `--log-level` | `info` | `error`, `warn`, `info`, `debug` or `trace` |
| `--log-format` | `text` | Or `json` |
| `--worker-threads` | `2` | More threads take more memory. Two are plenty on a laptop. |

The log goes to standard error. For more detail about one part, write `--log-level warn,kafka_broker=debug`.

## From the environment

| Variable | Same as |
|---|---|
| `DOZE_KAFKA_SASL_USERS` | `--sasl-user`, with commas between several |
| `DOZE_KAFKA_DELEGATION_TOKEN_SECRET_KEY` | `--delegation-token-secret-key` |
| `RUST_LOG` | `--log-level`, and wins over it |

## While it runs

These can change without a restart, on the console's **Settings** page or with `kafka-configs.sh --entity-type brokers`:

- `log.retention.ms` and `log.retention.bytes`
- `log.segment.bytes`
- `log.index.interval.bytes`
- `message.max.bytes`

A change is kept with the data and wins over the command line. In a project, retention that's written in `doze.hcl` wins over both at the next start.

Topic settings are in [Topics and messages](/docs/kafka/topics-and-messages/#a-topics-settings), and group settings in [Consumer groups](/docs/kafka/groups/#settings-of-a-share-group).

## Fixed limits

| | |
|---|---|
| Brokers | One |
| A transaction | Open for at most 15 minutes |
| A compressed batch | At most 64 MB unpacked |
| A read | Waits for new messages for at most 30 seconds |
| The note saved with an offset | At most 4,096 bytes |

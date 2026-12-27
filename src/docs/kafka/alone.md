---
title: Use it without doze
lead: The broker is one file. Download it, run it, and point a client at port 9092.
---

If you have doze, use [a block in your project](/docs/kafka/in-a-project/) instead. This page is for running the broker by hand.

## Two builds

| | The download | Built from source, or through doze |
|---|---|---|
| Topics, groups, transactions, retention, compaction | yes | yes |
| Sign-in and permissions | yes | yes |
| The console, and the Lab in it | no | yes |
| The schema registry | no | yes |
| TLS | no | yes |

The broker inside is the same. The download is kept small on purpose. It accepts the options for the parts it lacks, and says in its log that it ignores them, so one command line works for both. TLS is the exception: asking for it stops the start, because going on without it would be worse.

## Download and run

On a Mac with Apple silicon, or on Linux:

```sh
$ curl -fsSL https://doze-dev.com/install.sh | sh -s -- doze-broker
$ doze-broker
```

Or with Homebrew, `brew install doze-dev/tap/doze-broker`.

The first puts the program under `~/.local` and checks that the download is the released one. Run it again to update. On Windows, or to do it by hand:

1. Pick your file from [the releases](https://github.com/doze-dev/doze-broker/releases).

   | System | File |
   |---|---|
   | Mac, Apple silicon | `doze-broker_<version>_darwin_arm64.tar.gz` |
   | Linux, x86-64 | `doze-broker_<version>_linux_amd64.tar.gz` |
   | Linux, arm64 | `doze-broker_<version>_linux_arm64.tar.gz` |
   | Windows, x86-64 | `doze-broker_<version>_windows_amd64.zip` |

   There's no file for Macs with an Intel processor. `checksums.txt` is next to them.

2. Unpack it. For release 0.2.11 on a Mac:

   ```sh
   $ AT=https://github.com/doze-dev/doze-broker/releases/download
   $ AT=$AT/module/kafka/v0.2.11
   $ curl -LO $AT/checksums.txt
   $ curl -LO $AT/doze-broker_0.2.11_darwin_arm64.tar.gz
   $ shasum -a 256 -c checksums.txt --ignore-missing
   $ tar -xzf doze-broker_0.2.11_darwin_arm64.tar.gz
   $ cd doze-broker_0.2.11_darwin_arm64
   ```

3. Run it.

   ```sh
   $ ./doze-broker
   INFO doze_broker::run: listening addr=127.0.0.1:9092
   ```

That's all the setup there is. It listens on `127.0.0.1:9092`, for this computer only, and keeps its data in `./data`, in the folder you started it from. Ctrl-C stops it.

> On a Mac, get the file with `curl`. It isn't notarised by Apple, and macOS refuses to open a copy that a browser downloaded. If you have such a copy: `xattr -d com.apple.quarantine ./doze-broker`.

On Windows, unzip it and run `.\doze-broker.exe` in PowerShell. It isn't signed, so Windows may warn the first time: choose **More info**, then **Run anyway**. To check the file, compare `Get-FileHash <file>` with its line in `checksums.txt`.

## Try it

[kcat](https://github.com/edenhill/kcat) is a small command-line client (`brew install kcat`). Send two messages, with the part before `|` as the key:

```sh
$ kcat -b 127.0.0.1:9092 -t orders.placed -P -K '|' <<'EOF'
ord-48210|{"customer":"asha","total":8.95}
ord-48211|{"customer":"mateo","total":12.60}
EOF
```

Read them back:

```sh
$ kcat -b 127.0.0.1:9092 -t orders.placed -C -e -q \
    -f 'offset %o  %k  %s\n'
offset 0  ord-48210  {"customer":"asha","total":8.95}
offset 1  ord-48211  {"customer":"mateo","total":12.60}
```

And list what's there:

```sh
$ kcat -b 127.0.0.1:9092 -L
Metadata for all topics (from broker -1: 127.0.0.1:9092/bootstrap):
 1 brokers:
  broker 1 at 127.0.0.1:9092 (controller)
 1 topics:
  topic "orders.placed" with 1 partitions:
    partition 0, leader 1, replicas: 1, isrs: 1
```

You didn't make the topic. The broker did, when `kcat` first used the name. [Connect a client](/docs/kafka/connect/) has the lines for your own code.

## Get everything, from source

For the console, the Lab, the registry and TLS without doze, build it. You need [Rust](https://rustup.rs) and a C compiler.

```sh
$ git clone https://github.com/doze-dev/doze-broker
$ cd doze-broker
$ cargo build --release -p doze-broker
$ ./target/release/doze-broker
INFO doze_broker::run: listening addr=127.0.0.1:9092
INFO doze_broker::registry: the schema registry is listening
     url=http://127.0.0.1:8081
INFO doze_broker::web: the console is listening addr=127.0.0.1:9093
```

| Address | What |
|---|---|
| `127.0.0.1:9092` | The broker |
| `http://127.0.0.1:9093` | The console |
| `http://127.0.0.1:8081` | The schema registry |

If 9093 or 8081 is taken, the broker runs without that part and says so in its log. If you chose the address yourself and it's taken, it doesn't start.

`--no-default-features` builds the small one. The parts are called `console`, `registry`, `tls` and `module`; name the ones you want after `--features`.

## Change something

```sh
$ ./doze-broker --data-dir ~/kafka-data --retention-ms 604800000
```

`./doze-broker --help` lists every option, and [Every setting](/docs/kafka/settings/) explains them. The ones people want first:

| Option | Does |
|---|---|
| `--listen 127.0.0.1:9192` | Another port |
| `--data-dir <folder>` | Another place for the data |
| `--auto-create-topics=false` | Refuse topics nobody made |
| `--default-partitions 3` | More partitions for the ones it makes |
| `--kafka-version 3` | Behave like Kafka 3.9 |

Two brokers can run side by side, each with its own port and its own data folder. In a full build, also give each its own `--console-addr` and `--schema-registry-addr`.

## Clients in containers, or on another computer

A client connects to the address you gave it, once. The broker then tells it which address to use from there on. If the client can't reach that second address, it connects and then hangs. This is the most common trouble with any Kafka in a container, and it isn't about containers at all.

So when a client reaches the broker by another name than the one it listens on, say which:

```sh
$ ./doze-broker --listen 0.0.0.0:9092 \
    --advertised-host host.docker.internal
```

Now containers on this computer can use `host.docker.internal:9092`. But every client gets the same answer, also the ones that run on the computer itself, where that name may mean nothing. Either run such a broker for containers only, or make the name work outside too.

> `0.0.0.0` lets everyone on your network in. Read [Sign-in and TLS](/docs/kafka/sign-in-and-tls/) first.

## Stop, start again, clean up

Ctrl-C stops it cleanly. If it's killed, it loses nothing it said was written; the next start checks the end of its files. A power cut can cost the last half second, unless you start it with `--fsync-on-ack`. [What's safe when](/docs/kafka/topics-and-messages/#when-a-message-is-safe) has the details.

`doze-broker data` shows what takes the room, also while the broker runs:

```sh
$ ./doze-broker data
Data directory  ./data
On disk         56 KiB

KIND              SIZE  WHAT
Topics           305 B  1 topic, 1 partition
Metadata store  56 KiB  committed offsets of 1 group, …

TOPIC           SIZE  SHARE  PARTITIONS  SEGMENTS
orders.placed  305 B   0.5%           1         1  UNBOUNDED

Why each holds what it holds:
  orders.placed  No retention limit: it keeps everything written
                 to it, for ever.
```

With the broker stopped, you can give the room back:

| Command | Removes | Keeps |
|---|---|---|
| `doze-broker data empty --topic orders.placed` | the topic's messages | the topic, its settings, the groups' offsets |
| `doze-broker data empty --all-topics --yes` | all messages | the same |
| `doze-broker data erase --everything --yes` | topics, groups, transactions, schemas | users, permissions, the broker's settings |

Without `--yes`, the last two say what they would do and stop there. Add `--data-dir` if your data is somewhere else.

## Update and remove

To update, stop it, unpack the newer file, and start that one with the same data folder. To remove it, delete the program and the data folder. It puts nothing anywhere else.

## If it doesn't start

| It says | So |
|---|---|
| `listening on 127.0.0.1:9092` … `Address already in use` | Another program has the port, maybe another Kafka. Use `--listen`. |
| `another doze-broker is using the data directory` | One is already running on that folder |
| `--tls-cert and --tls-key need a build with the tls feature` | You have the small build |

It ends with code 2 when an option is wrong and with 1 for anything else.

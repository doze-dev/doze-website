---
title: Sleeping and waking
lead: A program that nobody is using is stopped, and started again when somebody connects. Here is what decides it, and how to change it.
---

Asleep means stopped. The process has ended and its memory is free. What remains is doze, listening at the program's address, and the program's files.

That's different from being paused, or from being pushed out of memory by the system. It's also why it works with any program: starting and stopping is something they all can do.

## A day in the life of a database

```text
 asleep ──── a connection ───▶ waking ──── ready ───▶ awake
    ▲                                                   │
    │                                          nobody uses it
    │                                                   ▼
    └──────────── two quiet minutes ──────────────── dozing
                                                        │
 awake ◀──────────────── somebody connects ─────────────┘
```

| State | In `doze status` | What it means |
|---|---|---|
| **Awake** | `●` | Running, and somebody is using it |
| **Dozing** | `◐` | Running, nobody is using it, and its time is counting down |
| **Asleep** | `·` | Stopped. The next connection wakes it |
| **Waking** | | Starting. Connections wait |

A program that's off, failed or crashing has a state of its own; see [below](#when-it-crashes).

## What wakes it

- **A connection to its address.** From your browser, your program, a database tool, anything.
- **Another block that needs it.** Waking `api` wakes `db` first.
- **You.** `doze wake db`, or a click in the app.
- **`doze up`**, for whatever you start with it.

The connection that woke it is held until the program is ready, and then passed through. The client sees a slow first answer, not an error. How slow depends on the program. A small service takes well under a second, and a large one takes as long as it always takes to start. [How we measure](/how-we-measure/) has our own figures.

If a client gives up sooner than a program can start, give the client more time, or keep that program awake.

## What keeps it awake

A program stays up while at least one of these is true:

| | What `doze why` says |
|---|---|
| Somebody is connected to it | *3 connections* |
| A running block needs it | *api needs it* |
| You pinned it | *pinned* |
| You have a terminal or a command running in its container | It says so |

When none is true, its time starts. Any new connection stops the clock.

### They fall asleep one after another

A database waits for the programs that use it. Its own time starts when the last of them has gone:

```text
              you close the page
                    │
 web     ███████████├── 2 min ──┤ asleep
 api     ███████████████████████├── 2 min ──┤ asleep
 db      ███████████████████████████████████├── 2 min ──┤ asleep
```

So a chain of three takes six minutes to be entirely asleep. When you want it now, `doze sleep` does it at once.

### Connections that stay open

Programs keep connections to a database open between queries. That counts as using it. It's rarely a problem, since the program goes to sleep first and its connections go with it. But a database tool left open on your desktop will hold a database awake until you close it.

A web page is kinder. When you open it by [name](/docs/idea/names/), doze counts requests, and an open tab that isn't doing anything doesn't hold the program. A tab with a live connection does. That's what a dev server with hot reload has, so close the tab, or let it be: it's awake because you're working on it.

At `localhost:3000` your browser's connection goes straight to the program, and browsers keep those open for a while after the page has loaded.

## Change the time

Two minutes is the default. Set it for everything, or for one block:

```hcl
defaults {
  sleep = "10m"
}

app "api" {
  run   = "npm run dev"
  port  = 8080
  sleep = "30s"
}

app "search" {
  run   = "./search"
  port  = 9000
  sleep = "never"
}
```

Short times save memory and make you wait more often. A program that takes a while to start deserves a longer time.

To keep something up just for now, without editing the file:

```sh
$ doze pin api
$ doze pin api --off
```

A pin ends with `doze down`.

## Programs that wait for work

> A program that fetches its own work needs `sleep = "never"`.

A connection wakes things up. Now think of a program that reads messages from Kafka, or jobs from a queue. *It* connects to the broker; nobody connects to it. If it went to sleep, a new message couldn't wake it, and it would sit in the queue unread.

So keep such a program awake:

```hcl
app "worker" {
  run   = "node worker.js"
  sleep = "never"

  env = {
    KAFKA_BROKERS = module.events.address
  }
}
```

With no `port`, an app never sleeps anyway, as there's nowhere to connect to. Write `sleep = "never"` when the program also has a port, for a health check for example.

What a worker needs stays awake with it. If that's more than you want running, stop the worker when you aren't working on it, with `doze off worker`, or start only the parts you need: `doze up web`.

The same goes for a program with a clock inside, that does something every hour. While it sleeps, the clock doesn't tick.

## What a program loses when it sleeps

Its files stay. What it only had in memory is gone, as with any restart:

- A session kept in memory: you're signed out.
- A cache that isn't written to disk: it's empty. Valkey and Redis write theirs down when they're stopped properly, if they have a volume. Memcached never does.
- A calculation that's halfway.

If losing it matters, it would matter in production as well, so it's worth knowing. If it doesn't suit you today, use `sleep = "never"`.

## What never sleeps by itself

| | Why |
|---|---|
| `sleep = "never"` | You said so |
| An `app` or `service` with no `port` | Nothing could wake it |
| An app with `direct = true` | It holds its own port, so doze can't listen there for it |

`doze sleep <name>` still puts these to sleep, and `doze wake <name>` brings them back.

> After a plain `doze sleep`, use `doze wake` if the project has workers. Opening its web page wakes the page and what that needs, but not a worker that waits for messages. Those would lie there until you wake it.

## Sleep, off, down

| | Runs? | Does a connection wake it? | Until |
|---|---|---|---|
| `doze sleep db` | No | Yes | Something needs it |
| `doze off db` | No | No. It's refused | `doze on db`, or a `doze down` and `doze up` |
| `enabled = false` in the file | No | No. It isn't there at all | You change the file |
| `doze down` | Nothing does | No. Nothing is listening | `doze up` |

## When it crashes

A program that ends with an error is started again: after a second, then two, then four, and so on. After five failed tries doze stops, so that a broken program doesn't spin all day. If it stays up for a minute, the count starts over.

```sh
$ doze why api
$ doze logs api
$ doze restart api
```

The first says how many tries there were, the second what the program printed, and the third tries again. An app with `watch` also gets another chance when you save a file.

An app can have its own rule, in a [`restart` block](/docs/reference/doze-hcl/).

When it's stopped, for sleep or anything else, a program is first asked to finish. It has eight seconds before it's ended. If it needs something special, give the block a `stop` command.

## Is it ready?

Waking is only useful if doze knows when to let the connection through. By default it's when the program's port answers. That's right for most. But some programs open the port before they can do anything; databases do it while they set themselves up. Say how to tell:

```hcl
ready = http("/healthz")
```

```hcl
ready = exec("pg_isready -h 127.0.0.1 -U app")
```

[What starts first](/docs/idea/order/#ready) has all four ways.

After that, doze asks now and then whether it's still well and shows the answer. It never restarts a program for being unwell. You may be in the middle of debugging it.

## Containers sleep in two steps

A container goes to sleep like everything else. On a Mac, containers run inside a small Linux machine, and when the last one is asleep that machine waits a while, then stops too. While it's waiting, waking a container is quick. After it has stopped, the first one takes longer, because the machine starts again. How long it waits is yours to set: see [Memory, proxies and mirrors](/docs/containers/settings/).

## Why is this awake?

```sh
$ doze why db
db is awake
  api needs it
```

It gives the reason that's true right now, and the last few times it woke and slept, with the cause of each. The app shows the same on the program's page. When your laptop is warmer than you'd expect, start there.

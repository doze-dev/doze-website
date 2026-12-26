---
title: Sleep and wake
lead: A container nobody is using can stop, give its memory back, and start again by itself when something connects. This page says when that happens and what decides it.
---

Try it with one you're running:

```sh
$ dzc sleep web
  · web went to sleep
  asleep is not off: a connection wakes it

$ dzc
   doze containers    · 1 asleep   13 MB given back
      NAME  STATE   IMAGE         ADDRESS         MEM      IN STATE
  ·   web   asleep  nginx:alpine  localhost:8088  [13 MB]  2s

$ curl -s localhost:8088 | grep title
<title>Welcome to nginx!</title>
```

The engine kept listening on port 8088 while the container was gone. When `curl` connected, the engine started the container, waited until it was ready, and passed the connection through. `curl` didn't notice.

## When a container sleeps by itself

It depends on who started it.

| Started by | Sleeps |
|---|---|
| A doze project | After two quiet minutes, unless the file says otherwise |
| You, with `dzc`, `docker` or Compose | Never, unless you ask |

A container you start by hand might be doing something on its own, and the engine can't know. So it leaves it alone until a label says how long is long enough:

```sh
$ docker run -d -p 5432:5432 --name db \
    -e POSTGRES_PASSWORD=app \
    -l dev.doze.sleep=120 postgres:18
```

That's 120 seconds without use. In a compose file:

```yaml
services:
  db:
    image: postgres:18
    ports: ["5432:5432"]
    labels:
      dev.doze.sleep: "120"
```

`never` says it outright. In a doze project you write `sleep = "10m"` or `sleep = "never"` in the block instead, and doze looks after it: see [Sleeping and waking](/docs/idea/sleep/).

## From awake to asleep

```text
  awake ── idle for its time ──▶ dozing ── 30 s or less ──▶ asleep
    ▲                              │                          │
    │                              │ any use: carries on      │
    ├──────────────────────────────┘ at once                  │
    └───────────── a connection starts it again ◀─────────────┘
```

**Dozing** is a short stop on the way. The container's processes are frozen where they stand. They use no processor, but the memory is still held. If something connects now, it carries on as if nothing happened.

After as long again as the idle time, but never more than half a minute, it goes to sleep for real: the engine asks the program to end, the way its image says to, and the memory goes back to your computer. The files stay. A database finishes its writes first, because it's asked to stop, not killed.

Waking is a normal start of the same container, with the same files. So what a program keeps only in memory is gone after a sleep. If a cache must not forget, tell it to save to disk, or don't let it sleep.

## What wakes it

- **A connection to a published port**, TCP or UDP. For UDP the first packet is held and delivered once the program listens.
- **`exec`**, `docker attach`, and `start`.
- **A neighbour being used**, when they share a network ([below](#containers-that-belong-together)).

Reading its log, its details or its files doesn't.

The connection that wakes a container waits until it's ready. "Ready" means that it listens on a published port, unless a label says something better. Some programs listen before they can really answer. For Postgres, this is a good one:

```sh
-l dev.doze.ready="exec:pg_isready -h 127.0.0.1"
```

[Labels](/docs/containers/labels/#devdozeready) has the other kinds. The wait is two minutes at most, and `dev.doze.ready-within` changes that. A browser that has waited more than a second gets a small page that reloads itself.

If a container fails to wake, the engine says so in the list and doesn't try again behind your back. Read `dzc logs`, then `dzc start` it, or press `r` in the terminal view.

## What keeps it awake

A container isn't idle while:

- a connection to it is open, even a silent one. An app that keeps a pool of database connections keeps the database awake
- a command runs in it with `exec`
- somebody is attached and can type
- it's still getting ready. One that takes long over its first start, such as a database loading a dump, is left alone while it works

Work a container does by itself, with nobody connected, isn't use. A container that reads from a queue or runs jobs on a timer has to say `never`.

## Containers that belong together

A Compose project's containers talk to each other by name over their own network. One that sleeps isn't on that network, so its neighbours couldn't wake it.

That's why containers on a network of their own sleep and wake together. None of them sleeps while another is in use. When one is used, the others wake first.

> One container without a sleep label keeps its whole network awake. If you want a Compose project to sleep, give every service the label.

A doze project doesn't have this rule. There, each block has its own address that doze listens on, so an API can wake its database by connecting to it, and each sleeps alone.

## Asleep isn't stopped

| | `dzc sleep` | `dzc stop` |
|---|---|---|
| Memory given back | yes | yes |
| Port still answers | yes, and wakes it | no |
| Until | something connects | you start it |
| What `docker ps` says | running | exited |

Docker's tools have no word for asleep, so `docker ps` shows a sleeper as running, with the label `dev.doze.state=sleeping`. For the same reason `docker rm` and `dzc rm` treat it like a running one, and want `-f`.

A container with no published port can't be put to sleep by hand. Nothing could reach it to wake it, so `dzc sleep` refuses.

## The Linux machine sleeps too

On a Mac, containers run inside one small Linux machine. It holds memory of its own, and it goes when nothing needs it.

- As long as a container is awake, it's up.
- When the last one ends or falls asleep, it stays for 30 minutes, so the next start is quick. Then it shuts down.
- If it has grown well beyond its starting size, it goes after one minute instead.
- When macOS runs short of memory, the wait gets shorter, or it goes at once.

A connection to a sleeping container starts the machine first and then the container. The 30 minutes are yours to change:

```sh
$ dzc settings warm 5m        # or 1h, off, always
```

`dzc sleep` with no name puts the machine to sleep now, and asks first if containers are awake. `dzc wake` starts it ahead of time.

Last of all, the engine's own process ends when it has had nothing to do for half a minute. Your computer starts it again at the next connection. When nothing is in use, nothing is running.

## On Linux

Containers sleep and wake by the same rules. There's no machine to put to sleep, so `warm` has nothing to do there.

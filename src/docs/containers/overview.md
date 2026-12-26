---
title: Containers
lead: doze has its own container engine, called doze-containers. It runs Docker images, answers the Docker API, and lets a container you aren't using sleep.
---

A container is a program packed together with everything it needs to run. The package is called an image. Databases, caches, search engines and mail catchers all come as images, so running one is quicker than installing the program.

Something has to run them, and that's the engine. doze-containers is one. It speaks the same API as Docker's engine, so the `docker` command, Compose, your editor and your test libraries work against it without knowing.

## Two ways to use it

| You have | What you use | What happens |
|---|---|---|
| **doze** | `container` blocks in `doze.hcl` | The engine is part of doze. There's nothing else to install. |
| **Only the engine** | `docker`, Compose and `dzc` | A small program you install by itself. No doze, no `doze.hcl`. |

It's the same engine. If you start with the engine alone and install doze later, doze uses the engine that's already there, with its images and containers. The other way round works too. A computer has one.

This part of the docs is about the engine and the containers you start by hand. For a container in a project's file, start with [Databases](/docs/guides/databases/) or [the `container` block](/docs/reference/doze-hcl/).

## What it looks like

```sh
$ dzc run -d -p 8088:80 --name web nginx:alpine
  ✓ create  web
  ✓ start   awake
  ╭─ web ──────────────────────────╮
  │ open     http://localhost:8088 │
  │ sleeps   not by itself         │
  │ logs     dzc logs -f web       │
  │ stop     dzc stop web          │
  ╰────────────────────────────────╯
```

`dzc` is the engine's own command. If you have doze, `doze containers` is the same command under another name: same words, same options, same exit codes. Where these pages say `dzc ps`, you can type `doze containers ps`.

## What runs where

On a Mac, Linux images need a Linux kernel. The engine starts one small virtual machine and runs every container inside it. The machine starts when a container needs it and stops when none does.

On Linux there's no virtual machine. The engine is a system service, and containers run on your own kernel.

```text
  docker · compose · your editor · dzc
                  │
                  ▼
          the engine (starts when something
          connects, leaves when idle)
                  │
     ┌────────────┴────────────┐
     ▼                         ▼
  on a Mac:                 on Linux:
  one small Linux           your own kernel
  machine, awake only
  while it's needed
     │                         │
     ▼                         ▼
  containers                containers
```

So there are three things that can rest: a container, the Linux machine, and the engine. Each wakes when somebody uses it. [Sleep and wake](/docs/containers/sleep/) has the whole story.

## What `dzc` does, and what stays with `docker`

`dzc` is for looking at containers, running a quick one and looking after the engine. It doesn't try to replace the `docker` command.

| You want to | Use |
|---|---|
| Run, stop, sleep, open, or look inside a container | `dzc` or `docker` |
| See everything at once, with memory and logs | `dzc top` |
| Change memory, proxies or mirrors, clean up the disk | `dzc` |
| Build an image | `docker build`, `docker compose build` |
| Sign in to a registry, push, pull a private image | `docker login`, `docker push`, `docker pull` |
| Run a compose file | `docker compose` |
| Make networks and volumes by hand, copy files in and out | `docker` |

The engine doesn't come with the `docker` command. Install that separately if you want it: [Use it without doze](/docs/containers/install-alone/#the-docker-command) says how.

## What it needs

- **A Mac** with Apple silicon and macOS 26.
- **Linux** on x86-64 or arm64, with systemd and a recent kernel.
- **Windows**: not yet. `dzc` starts there and says so.

It isn't a production engine, and it has no swarm mode. [Docker compatibility](/docs/containers/compatibility/) lists what it answers and what it refuses.

## Where to go next

- [Use it without doze](/docs/containers/install-alone/): install it, and point `docker` at it.
- [Run and build](/docs/containers/run-and-build/): the everyday commands.
- [Sleep and wake](/docs/containers/sleep/): the part that's different here.

---
title: Labels
lead: A label is a note on a container. A few of them tell the engine how a container should sleep, and when it's ready.
---

Labels work wherever you start the container:

```sh
$ dzc run -d -p 5432:5432 --name db \
    -e POSTGRES_PASSWORD=app \
    -l dev.doze.sleep=300 \
    -l dev.doze.ready="exec:pg_isready -h 127.0.0.1" \
    postgres:18
```

```yaml
services:
  db:
    image: postgres:18
    labels:
      dev.doze.sleep: "300"
      dev.doze.ready: "exec:pg_isready -h 127.0.0.1"
```

Other engines ignore labels they don't know, so they do no harm in a shared compose file.

A label is part of the container. To change one, make the container again; `docker compose up -d` does that for you.

> In a doze project, don't use these. A `container` block has `sleep`, `ready` and `ready_timeout` for the same things: [the `container` block](/docs/reference/doze-hcl/).

| Label | Says |
|---|---|
| [`dev.doze.sleep`](#devdozesleep) | How long it may be idle before it sleeps |
| [`dev.doze.ready`](#devdozeready) | How to tell that it's ready |
| [`dev.doze.ready-within`](#devdozeready-within) | How long connections wait for that |
| [`dev.doze.domains`, `http-port`, `names`, `ca`](#labels-for-doze-names) | Its names, if you also have doze |
| [`dev.doze.state`](#devdozestate) | Not for you to set: shows that it's asleep |

## dev.doze.sleep

A number of seconds, or `never`.

| Value | Means |
|---|---|
| `120` | Sleep after 120 seconds without use |
| `never` | Stay awake |
| no label | Stay awake |

What counts as use, and why a whole Compose project needs it, is in [Sleep and wake](/docs/containers/sleep/).

## dev.doze.ready

While a container starts, the engine holds connections to it. This label says what to wait for.

| Value | Ready when |
|---|---|
| no label | one of its published TCP ports listens. With none published, as soon as it runs. |
| `port` | all its published TCP ports listen |
| `health` | its image's or compose file's health check passes |
| `exec:pg_isready -h 127.0.0.1` | the command, run inside the container, ends well |
| `exec:["redis-cli","ping"]` | the same, with each argument by itself |
| `http:/healthz` | that page answers with a 2xx or 3xx status |
| `http:8080/healthz` | the same, on another port |
| `log:ready to accept connections` | a line it prints has this text |

A health check isn't used unless you say `health`. Many images have a slow one, and you'd wait for it.

Postgres is worth a label. On its very first start it runs for a moment, sets itself up, and starts again. `pg_isready -h 127.0.0.1` waits for the second one, because the first doesn't listen there.

## dev.doze.ready-within

How long a connection waits for a container to become ready. The default is two minutes, and the most is one hour. Write `90s`, or a plain number for milliseconds: `90000`.

When the time is up, waiting connections are closed, and the container's log says what was missing. The container isn't stopped. If it becomes ready later, it works from then on.

## Labels for .doze names

These matter only when doze is on your computer too, because doze is what makes [names](/docs/idea/names/) work.

| Label | Value | Does |
|---|---|---|
| `dev.doze.domains` | `shop.containers.doze` or `docs.containers.doze@8080` | More names for it, with commas between, up to 16. `@8080` says which port. |
| `dev.doze.http-port` | `8080`, `8443:https` | Which port is its web page, when the engine picks the wrong one |
| `dev.doze.names` | `off` | No name for this one |
| `dev.doze.ca` | `true` | The container trusts doze's certificates, so it can open `https://` names itself |

## dev.doze.state

Docker's tools can't show "asleep", so they show a sleeping container as running. The engine adds `dev.doze.state=sleeping` while it sleeps, and scripts can look for that:

```sh
$ docker ps --filter label=dev.doze.state=sleeping
```

You may see other labels that start with `dev.doze.`, such as `dev.doze.stack` and `dev.doze.block`. doze puts them on a project's containers to know its own. Leave those alone.

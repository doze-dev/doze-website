---
title: Compose
lead: Your compose files run as they are. Point the docker command at the engine, and docker compose does the rest.
---

Compose is Docker's tool for running several containers from one file. It's part of what you install with the `docker` command, not of the engine: [the docker command](/docs/containers/install-alone/#the-docker-command). Homebrew's version prints a line to add to `~/.docker/config.json`, so that `docker compose` finds it.

## Bring a project up

This file has a web page, an API, a database, a cache and a mailbox:

```yaml
name: market
services:
  web:
    build: ./web
    ports: ["8088:80"]
    depends_on: [api]
  api:
    build: ./api
    ports: ["3300:3000"]
    environment:
      DATABASE_URL: postgres://market@db:5432/market
      REDIS_URL: redis://cache:6379
    depends_on:
      db: { condition: service_healthy }
  db:
    image: postgres:18-alpine
    environment:
      POSTGRES_USER: market
      POSTGRES_HOST_AUTH_METHOD: trust
    ports: ["5532:5432"]
    volumes: ["orders:/var/lib/postgresql"]
    healthcheck:
      test: ["CMD", "pg_isready", "-h", "127.0.0.1", "-U", "market"]
      interval: 1s
      retries: 30
  cache:
    image: valkey/valkey:9-alpine
    ports: ["6479:6379"]
  mail:
    image: axllent/mailpit
    ports: ["8125:8025"]
volumes:
  orders:
```

```sh
$ docker compose up -d
 ✔ Network market_default   Created
 ✔ Volume market_orders     Created
 ✔ Container market-mail-1  Started
 ✔ Container market-cache-1 Started
 ✔ Container market-db-1    Healthy
 ✔ Container market-api-1   Started
 ✔ Container market-web-1   Started
```

`dzc` shows them together, under the project's name:

```sh
$ dzc
   doze containers    ● 5 awake
      NAME            STATE  IMAGE                   ADDRESS
  market ───────────────────────────────────────────────────
  ●   market-api-1    awake  market-api              localhost:3300
  ●   market-cache-1  awake  valkey/valkey:9-alpine  localhost:6479
  ●   market-db-1     awake  postgres:18-alpine      localhost:5532
  ●   market-mail-1   awake  axllent/mailpit         localhost:8125
  ●   market-web-1    awake  market-web              localhost:8088
```

In [the terminal view](/docs/containers/the-terminal-view/#a-compose-project), `⏎` on the name opens the project with its file and all its logs.

`up --wait`, `down`, `down -v`, `build`, `watch`, `logs`, `exec` and `ps` do what you know. If something behaves differently here than with Docker's own engine, that's a bug, and we'd like [to hear about it](/docs/help/report-a-problem/).

## Let it sleep

Compose containers don't sleep by themselves. Add a label, and they do:

```yaml
x-sleep: &sleep
  labels:
    dev.doze.sleep: "120"

services:
  web:
    <<: *sleep
    build: ./web
  api:
    <<: *sleep
    build: ./api
  db:
    <<: *sleep
    image: postgres:18-alpine
```

`120` is seconds without use. The `x-sleep` part is ordinary YAML, so that you write the label once.

> Give the label to every service. Containers of one project sleep and wake together, and one without the label keeps all of them awake.

Open the web page later and the whole project wakes, in the order it started. [Sleep and wake](/docs/containers/sleep/#containers-that-belong-together) says why they go together. Other engines ignore the label, so the file stays good for everyone on your team.

`docker compose up` in the foreground doesn't keep anything awake: watching the output isn't use.

## Names and ports

Inside the project, services call each other by their service name and the port inside: `db:5432`. From your computer, use the published ports. If a port is already taken by another project, `up` fails and says which. [Networking](/docs/containers/networking/) has the rest.

## Your compose file, or doze.hcl?

With only the engine, stay with Compose. It works, and nothing needs changing.

With doze you have a choice. `doze init` reads your compose file and writes a `doze.hcl` from it. What you gain:

- each part sleeps by itself, not the project as one
- your own code runs straight from its folder, with no image to rebuild
- names in place of ports, so projects don't collide

[Coming from Compose](/docs/guides/from-docker-compose/) goes through it, line by line. You can also keep some things in Compose and some in doze. They run on the same engine and don't get in each other's way.

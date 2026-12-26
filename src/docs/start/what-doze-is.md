---
title: What doze is
lead: doze runs a whole project on your laptop, with everything the project needs, from one file. What you aren’t using sleeps, and wakes when something asks for it.
---

Most projects are more than the code in their folder. A small shop might be a web page, four services, two databases, a message broker, some storage and a mailbox. To change one line, you need all of it running.

People usually get there with a page of instructions, several installs and a few terminal tabs. doze replaces that with one file in the project and one command.

```sh
$ doze up
```

## The idea

A program that is waiting does nothing, but it still takes memory. On a laptop most programs are waiting most of the time.

So doze stands in front of each one. It holds the program's address and listens there, whether or not the program is running. When a connection arrives, doze starts the program, waits until it's ready, and passes the connection through. When nobody has used the program for a while, doze stops it and keeps listening.

Your code can't tell. It connects to the database as it always does, and the database answers. The first connection after a sleep takes a little longer, and that's the only difference.

```text
 your browser            doze                  the program
      │                    │                        ·  asleep
      ├─ opens the page ──▶│                        ·
      │                    ├─ starts it ───────────▶│  awake
      │                    │◀──────────────── ready ┤
      │◀─ the page ────────┼────────────────────────┤
      │                    │                        │
      ·  two quiet minutes ├─ stops it ────────────▶·  asleep
      ·                    │  (still listening)     ·
```

Three things follow from this:

- **You start everything, and pay for what you use.** `doze up` makes a whole project ready. Only the parts somebody talks to take memory.
- **Several projects can be up at once.** The ones you aren't working on are asleep.
- **Nothing needs an odd port.** Each part has a name, such as `api.shop.doze`, so two projects can both have a database on 5432. The names open after [a one-time set-up](/docs/idea/names/). Until then everything is at `127.0.0.1` and its port.

## What you write

One file, `doze.hcl`, in your project's folder. This is a web service with a Postgres database:

```hcl
container "db" {
  image = "postgres:18"
  port  = 5432
  ready = exec("pg_isready -h 127.0.0.1 -U app")
  url   = "postgres://app:app@$HOST:$PORT/app?sslmode=disable"

  env = {
    POSTGRES_USER     = "app"
    POSTGRES_PASSWORD = "app"
    POSTGRES_DB       = "app"
  }

  volume "data" {
    path = "/var/lib/postgresql"
  }
}

app "api" {
  run   = "npm run dev"
  port  = 3000
  ready = http("/")

  env = {
    DATABASE_URL = container.db.url
  }
}
```

The first block runs Postgres from its own image. The second runs your code, with the command you already use. `container.db.url` gives your code the database's address. It also tells doze that the database comes first.

You don't have to write it by hand. `doze init` reads your project, or your compose file, and writes one for you.

## What it can run

| In the file | What it is |
|---|---|
| `app` | Your own code, started with your own command. No image needed. |
| `container` | Anything that comes as a Docker image: databases, caches, search, mail catchers. doze has its own container engine, so you don't need another. |
| `module` | A service made for doze. There are two: `kafka`, a Kafka-compatible broker, and `aws`, which answers the AWS APIs. |
| `task` | A command that runs and finishes, such as a migration. It runs again only when its files change. |

## The platform and its tools

**doze** is the platform: the app, the `doze` command and everything above. Three of its parts are also tools you can use without the rest:

- **doze-containers**, a Docker-compatible container engine for the terminal
- **doze-broker**, a broker that speaks the Kafka protocol
- **doze-cloud**, which answers the AWS APIs on your laptop

With doze you have all three already.

## What it isn't

- **It isn't for production.** doze runs things for the person at the keyboard. Your servers stay as they are.
- **It doesn't change your code.** No library, no agent, nothing to import. If you delete doze, your project still runs the way it did before.
- **It isn't a cloud service.** There's no account, and nothing about your project leaves your laptop.

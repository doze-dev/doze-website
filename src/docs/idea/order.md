---
title: What starts first
lead: You don’t write an order down. When one block uses another, doze knows which comes first, and waits until it’s ready before going on.
---

A program that starts before its database is an old annoyance: it fails, you start it again, and it works. People put `sleep 5` in a script and hope.

doze gets the order from what you've already written.

## Using a block is waiting for it

```hcl
app "api" {
  run  = "npm run dev"
  port = 8080

  env = {
    DATABASE_URL = container.db.url
  }
}
```

`api` reads something from `db`. So whenever `api` starts, doze first wakes `db`, waits until it's ready, and only then runs your command. This holds for `doze up`, and just the same when a connection wakes `api` in the afternoon.

```text
 db ───── waking ──▶ ready
                       │
 migrate               ├── runs ──▶ done
                       │              │
 api                                  ├── starting ──▶ ready
```

A block that starts first also stays for as long as it's needed. While `api` runs, `db` won't sleep.

## Saying it yourself

Sometimes a program needs another without using its address. A migration is the usual one. List those in `after`:

```hcl
app "api" {
  run   = "npm run dev"
  port  = 8080
  after = [task.migrate]
}
```

You name blocks by kind and name, with no quotes. There are three ways to wait:

| Written | `api` goes on when |
|---|---|
| `container.db` | It's ready. For a task: it has finished without an error |
| `started(app.search)` | It has started, ready or not |
| `lazy(container.cache)` | At once. It isn't started for this |

You can also write `ready(…)` or `healthy(…)`; they mean the same as the plain name.

`lazy` is for something a program can do without. Say `api` uses a cache only for one page. With `lazy`, the cache stays asleep until that page connects to it.

Going round in a circle isn't possible, and `doze lint` shows you where it is:

```text
error[DZ0301]: dependency cycle between instances
   = a → b → a
```

Often one of the two needs only the other's address, for a link or a callback. Write that address as plain text instead of reading it from the block.

## Ready

"Started" isn't "ready". A database may take a few seconds to look over its files before it answers. `ready` says how to tell:

| Check | It's ready when |
|---|---|
| `tcp()` | Its port accepts a connection |
| `http("/healthz")` | That page answers with success or a redirect. A 404 is not ready |
| `log("ready for connections")` | It prints this |
| `exec("pg_isready -h 127.0.0.1")` | The command succeeds. In a container, it runs inside |

If you write none:

- With a `port`, it's ready when the port answers.
- Without one, it's ready when it has been running for a moment without ending.

Give a database an `exec` check. Many open their port once during their first set-up, close it, and open it again. A port check can be fooled by that.

doze looks often at first and then less so, up to one minute. For something slow, such as a program that compiles first, allow more:

```hcl
app "search" {
  run           = "cargo run --release"
  port          = 9000
  ready         = http("/healthz")
  ready_timeout = "5m"
}
```

When the time is up, doze says so, with the last lines of its log. What waited for it doesn't start. The program itself is left running, since it may be a database in the middle of its first set-up, and stopping that halfway would do harm. If it gets ready after all, doze notices.

## Tasks

A task is a command that ends: a migration, `npm install`, a build. It runs when something needs it, and is skipped when there's nothing new to do.

```hcl
task "migrate" {
  run    = "npm run migrate"
  inputs = ["migrations/*.sql"]
  env    = { DATABASE_URL = container.db.url }
}

app "api" {
  run   = "npm run dev"
  port  = 8080
  after = [task.migrate]
}
```

When `api` starts, doze looks at `migrate` and runs it if one of these is true:

| Reason | |
|---|---|
| *first run* | It has never run on this computer |
| *failed last time* | It ended with an error |
| *inputs changed* | A file matching `inputs` is different |
| *is missing* | Something listed in `outputs` isn't there any more |
| *data is new* | The database behind it was reset |

Otherwise `api` starts straight away. That's why waking a program in the afternoon doesn't run your migrations again.

> Without `inputs`, a task runs once and then only if it fails. A new migration would be missed. Always list the files it depends on.

`outputs` suits builds. If the built file is gone, the task runs again:

```hcl
task "build" {
  run     = "go build -o .doze/bin/api ./cmd/api"
  inputs  = ["go.mod", "**/*.go"]
  outputs = [".doze/bin/api"]
}
```

If a task fails, what waits for it doesn't start, and the task's own output is shown. Fix the cause and start again.

### Tasks you run yourself

Some things should happen only when you say so, such as filling a database with test data:

```hcl
task "seed" {
  run    = "npm run seed"
  manual = true
  after  = [task.migrate]
  env    = { DATABASE_URL = container.db.url }
}
```

```sh
$ doze task seed
```

It wakes what it needs, waits for the migration, and runs every time you ask. `doze task` alone lists every task and when it last ran.

[Migrations and test data](/docs/guides/migrations-and-seeds/) has recipes for this.

## Small steps around a program

For something that belongs to one app, you don't need a task:

| Argument | Runs |
|---|---|
| `setup` | Once, before the first start. Again after a reset |
| `on_ready` | Each time the program is ready |
| `stop` | In place of the usual request to stop |

```hcl
app "docs" {
  run      = "./docs-server --data $DATA"
  port     = 7000
  setup    = "./docs-server init --data $DATA"
  on_ready = "echo the docs are up"
}
```

Use a task when several programs wait for the same thing, or when it should run again because a file changed.

## Starting part of a project

You don't have to start everything. Name what you want, and its needs come along:

```sh
$ doze up web
```

See the plan without starting anything:

```sh
$ doze up web --dry-run
```

The next time you type `doze up` on its own, it offers the same set again. `doze up --all` starts everything. Blocks you didn't start are asleep, not absent: a connection still wakes them.

## Leaving something out

`enabled = false` takes a block out of the project, as if it weren't in the file, without your having to delete it:

```hcl
variable "with_search" {
  type    = bool
  default = false
}

app "search" {
  run     = "./search"
  port    = 9000
  enabled = var.with_search
}
```

For a single session, `doze off search` does it without a change to the file.

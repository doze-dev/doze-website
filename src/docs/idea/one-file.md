---
title: One file
lead: A project is a folder with a doze.hcl in it. The file says what the project needs and how the parts connect. doze works out the rest.
---

Everything doze knows about your project is in `doze.hcl`. There's nothing to click together first and no hidden list of services. Give someone the folder, and they have what you have.

The file describes what should be there. It isn't a script: the order you write things in doesn't matter, and nothing in it runs until doze needs it.

## The parts

A project is made of blocks. Each has a kind and a name you choose:

```hcl
stack = "shop"

container "db" {
  image = "postgres:18"
  port  = 5432
  ready = exec("pg_isready -h 127.0.0.1 -U app")
  url   = "postgres://app:app@$HOST:$PORT/shop?sslmode=disable"

  env = {
    POSTGRES_USER     = "app"
    POSTGRES_PASSWORD = "app"
    POSTGRES_DB       = "shop"
  }

  volume "data" {
    path = "/var/lib/postgresql"
  }
}

module kafka "events" {
  version = 4
  port    = 9092
  topic "orders" { partitions = 3 }
}

task "migrate" {
  run    = "npm run migrate"
  inputs = ["migrations/*.sql"]
  env    = { DATABASE_URL = container.db.url }
}

app "api" {
  run   = "npm run dev"
  port  = 8080
  ready = http("/healthz")
  after = [task.migrate]

  env = {
    DATABASE_URL  = container.db.url
    KAFKA_BROKERS = module.events.address
  }
}
```

| Kind | What it's for | Example |
|---|---|---|
| `app` | Code you're working on | An API, a web page, a worker |
| `container` | Anything that comes as an image | Postgres, Valkey, Mailpit |
| `module` | One of doze's own two services: Kafka, or the AWS APIs | `module aws "cloud"` |
| `task` | A command that does its work and ends | A migration, an install, a build |
| `service` | A finished program without an image, installed or downloaded | A tool that's a single file to run |

`service` and `app` are close relatives. An `app` is yours, so it can restart when its files change and have its own web domain. A `service` is somebody else's, so doze can download it and pin the version.

`stack` is the project's name. In commands and in the file, "stack" means just this: a project with everything it runs. Without the line, the folder's name is used. Say it outright, as names, addresses and stored data are made from it.

## Blocks refer to each other

This is the heart of the file:

```hcl
env = {
  DATABASE_URL = container.db.url
}
```

You don't write an address. You name the block, and doze puts in whatever the address is. Three things come from that one line:

- **Your program gets the right address**, on your computer and on everyone else's.
- **The database starts first**, and is ready before your program starts.
- **The database stays awake** for as long as your program is running.

What you can read from a block:

| | |
|---|---|
| `container.db.url` | A full address, as a library wants it |
| `container.db.address` | The host and the port: `db.shop.doze:5432` |
| `container.db.host`, `container.db.port` | One of the two |

You can build your own with `"postgres://me:pw@${container.db.address}/other"`. Everything that can be read is in [References and functions](/docs/reference/expressions/).

If you write an address by hand instead, it works, but doze can't see the connection. It won't start the database first.

## Settings that can differ

A `variable` is a value somebody can change without editing the file:

```hcl
variable "log_level" {
  default = "info"
}

app "api" {
  run  = "npm run dev"
  port = 8080
  env  = { LOG_LEVEL = var.log_level }
}
```

```sh
$ doze up --var log_level=debug
```

It can also come from the environment, as `DOZE_VAR_log_level`, or from a file ending in `.auto.doze.vars`. A variable marked `sensitive` is never shown in messages, by the command or in the app.

`env("NAME")` reads your environment, and then `.env`. Use it for passwords, so that they aren't in the file. [Settings and secrets](/docs/guides/env-and-secrets/) covers all of this.

## The same settings for everything

`defaults` saves repeating yourself:

```hcl
defaults {
  sleep = "5m"
  env   = { TZ = "UTC" }
}
```

A block's own value wins. If you leave `defaults` out, blocks sleep after two minutes and have [names](/docs/idea/names/).

## More than one file

Most projects need one. When it gets long, split it: every file next to `doze.hcl` whose name ends in `.doze.hcl` is read with it, as if they were one. The name before that is up to you: `databases.doze.hcl`, `tasks.doze.hcl`.

A file ending in `.override.doze.hcl` changes blocks written elsewhere, and only their `port`, `enabled`, `sleep` and `version`. Keep one out of git for what differs on your own computer, such as a port that's taken:

```hcl
container "db" {
  port = 5433
}
```

There's no way to include a file from somewhere else.

doze looks for `doze.hcl` in the folder you're in, then in the folders above it, so commands work from anywhere in the project.

## When you change it

doze doesn't act on a change by itself while a project is running. That way a half-finished edit can't stop your database. When you're done:

```sh
$ doze lint
$ doze up
```

`doze up` compares the file with what's running. If something is different, it stops the project, starts it with the new file, and wakes what was awake before. Data stays.

One change needs less: a new `url` is read while the project runs, because it only says how to reach something. Everything else, including another topic or bucket inside a module block, takes that short restart.

If the file has a mistake, doze says where, and what's running keeps running:

```text
error[DZ0301]: reference to undeclared container "cache"
  --> doze.hcl:4:15
   |
 4 |   env = { U = container.cache.url }
   |               ^^^^^^^^^^^^^^^^^^^ did you mean container.cachee?
   |
   = no container named "cache" is declared.
  fix: correct it in doze.hcl, then: doze lint
```

## The language

It's HCL, the language Terraform uses. If you haven't seen it: `name = value` sets something, `{ }` holds a block's contents, `[ ]` is a list, and `#` starts a comment. Strings can hold values, as in `"${var.name}-test"`. There are conditions, loops over lists and about fifty functions, though most files need none.

`doze fmt` lines everything up in the standard way.

## Other files you'll see

| File | What it is | Commit it? |
|---|---|---|
| `doze.hcl` | The project | Yes |
| `doze.lock` | The exact versions of [modules and downloads](/docs/idea/modules/) | Yes |
| `.doze/` | What has run on this computer | No |
| `.env` | Yours, as always. Read by `env()` | No |

Data and logs aren't in your project's folder. See [Your data](/docs/idea/data/).

## Every block and setting

[doze.hcl](/docs/reference/doze-hcl/) lists all of them. What goes inside a module's block is on its own page in the registry: [aws](/registry/doze/aws/) and [kafka](/registry/doze/kafka/).

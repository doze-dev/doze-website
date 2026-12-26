---
title: doze.hcl
lead: Every block, every argument, its type and its default. For how the file is meant to be used, start with One file; this page is for looking things up.
---

`doze.hcl` sits in your project's folder and says what the project runs. It's written in HCL, the language Terraform uses. `doze lint` checks it without starting anything, and points at the line that's wrong.

## The blocks

| Block | What it's for | How many |
|---|---|---|
| [`defaults`](#defaults) | Values for every block that doesn't set its own | one |
| [`app "name"`](#app) | A program of yours, started with your own command | any |
| [`container "name"`](#container) | Anything that comes as an image | any |
| [`module type "name"`](#module) | A service made for doze: `kafka` or `aws` | any |
| [`service "name"`](#service) | A program that isn't yours, from your computer or a download | any |
| [`task "name"`](#task) | A command that runs and ends, such as a migration | any |
| [`variable "name"`](#variable) | A value that can be given from outside | any |
| [`locals`](#locals) | Names for values you use twice | any |
| [`output "name"`](#output) | A value `doze output` prints | any |
| [`tls`](#tls) | A certificate for modules that answer TLS themselves | one |

A block's name is also its address, so names are unique in the file whatever the kind: an `app` and a `container` can't both be `api`.

## A whole file

```hcl
stack = "shop"

defaults {
  sleep = "2m"
}

variable "db_password" {
  default   = "app"
  sensitive = true
}

container "db" {
  image = "postgres:18"
  port  = 5432
  ready = exec("pg_isready -h 127.0.0.1 -U app")
  url   = "postgres://app:${urlencode(var.db_password)}@$HOST:$PORT/app"

  env = {
    POSTGRES_USER     = "app"
    POSTGRES_PASSWORD = var.db_password
    POSTGRES_DB       = "app"
  }

  volume "data" {
    path = "/var/lib/postgresql"
  }
}

module kafka "events" {
  version = 4

  topic "orders" {}
}

task "migrate" {
  run    = "npm run migrate"
  inputs = ["migrations/*.sql"]

  env = {
    DATABASE_URL = container.db.url
  }
}

app "api" {
  run   = "npm run dev"
  port  = 3000
  ready = http("/healthz")
  after = [task.migrate]

  env = {
    DATABASE_URL  = container.db.url
    KAFKA_BROKERS = module.events.address
  }
}

output "api" {
  value = app.api.url
}
```

## At the top of the file

These stand on their own, outside any block. All are optional.

| Argument | Type | Default | What it does |
|---|---|---|---|
| `stack` | string | the folder's name | The project's name, and the middle of its addresses: `api.shop.doze`. Letters are made small, and anything but letters and digits becomes `-`. It can't be `shared`, which doze uses itself, nor `containers` while names are on |
| `doze` | string | none | The oldest doze that may read this file, as in `">= 0.3.0"`. An older one stops and says so |
| `home` | path | `$DOZE_HOME`, else `~/.doze` | Where doze keeps things for this project. A relative path starts from the file |
| `data_dir` | path | `<home>/projects/<folder>-<hash>` | Where this project's data and logs are kept |

The hash in `data_dir` is made from the folder's path. A project you move or rename therefore starts with empty data in its apps and modules, unless you set `data_dir`. [Your data](/docs/idea/data/) has more on this.

## defaults

| Argument | Type | Default | What it does |
|---|---|---|---|
| `sleep` | duration or `"never"` | `"2m"` | How long a block is unused before it sleeps |
| `names` | true or false | `true` | Every block has a name of its own, such as `api.shop.doze`. With `false`, or on a computer that isn't set up for names, blocks answer on `127.0.0.1` instead. See [Names and addresses](/docs/idea/names/) |
| `dir` | path | the file's folder | Where `dir` and `env_file` start from in apps, services and tasks. Containers don't use it |
| `env` | map | none | Variables added to every app, service, task and container. A block's own value wins |
| `ready_timeout` | duration | see each block | How long a start may take. Not for tasks |
| `log_runs` | number | `5` | How many runs of each block's output are kept |
| `log_size` | size | `"10MB"` | How much output is kept for a block, over all its runs |
| `restart` | block | see [restart](#restart) | For apps and services without a `restart` of their own |

```hcl
defaults {
  sleep = "10m"

  env = {
    LOG_LEVEL = "debug"
  }
}
```

## app

Your own code. doze runs the command in your project's folder, on your computer, with no image.

| Argument | Type | Default | What it does |
|---|---|---|---|
| `run` | string | required | The command. It runs in a shell, so `&&`, pipes and `$PORT` work |
| `port` | number | none | The port people reach it on. doze listens there and gives your program another one in `$PORT`. An app with no port never sleeps by itself |
| `protocol` | `"tcp"`, `"udp"`, `"both"` | `"tcp"` | What the port carries |
| `direct` | true or false | `false` | The app listens on `port` itself and doze stays out of the way. It then can't sleep or be woken by a connection |
| `dir` | path | `defaults.dir` | The folder it runs in |
| `env` | map | none | Its variables. `PORT` and `HOST` can't be set here while doze holds the port |
| `env_file` | path | none | A file of `NAME=value` lines, starting from `dir`. `env` wins over it |
| `ready` | [probe](#ready) | its port answers | How doze knows it can be used |
| `ready_timeout` | duration | `"60s"` | How long that may take |
| `setup` | string or list | none | Commands to run once, before the first start. They run again if you change them, or after a reset |
| `on_ready` | string or list | none | Commands to run each time it's ready |
| `stop` | string or list | a normal stop signal | Commands that stop it, in place of the signal. They have 10 seconds |
| `sleep` | duration or `"never"` | `defaults.sleep` | How long it's unused before it sleeps. Needs a port that doze holds |
| `watch` | list of patterns | none | Restarts it when a matching file changes |
| `console` | URL | none | A page of its own that the app's Open button opens |
| `domains` | list | none | Your own host names for it, such as `"dev.acme.com"` or `"*.dev.acme.com"`. Not with `names = false`. See [https and your own domains](/docs/guides/https-and-domains/) |
| `cert`, `key` | paths | doze makes them | Your certificate for `domains`. Both or neither, and it must cover every domain listed |
| `restart` | block | see [restart](#restart) | What happens when it crashes |

It also takes [`after`, `enabled`, `count` and `for_each`](#in-every-block).

```hcl
app "api" {
  run   = "go run ./cmd/api"
  port  = 8080
  watch = ["**/*.go"]
  setup = "go mod download"

  restart {
    max_retries = 3
  }
}
```

### What your program is given

| Variable | What it holds |
|---|---|
| `PORT`, `HOST` | Where to listen. Only when doze holds the port |
| `DATA` | A folder of its own that stays between runs and is emptied by a reset |
| `NODE_EXTRA_CA_CERTS`, `SSL_CERT_FILE`, `REQUESTS_CA_BUNDLE`, `DOZE_CA_FILE` | With names on: certificates that include doze's own, so `https://api.shop.doze` is trusted |

It also has the variables of the shell that started doze. `env_file` wins over those, and `env` wins over both. The project's `.env` file isn't given to anything by itself: see [Settings and secrets](/docs/guides/env-and-secrets/).

## container

An image, run by doze's own container engine.

| Argument | Type | Default | What it does |
|---|---|---|---|
| `image` | string | required | `"postgres:18"`, `"ghcr.io/owner/name:tag"`, or either with `@sha256:…` |
| `port` | number | none | The port the program inside listens on. You reach it as `db.shop.doze:5432`, or on `127.0.0.1` without names. For a program with several, this is the main one |
| `host_port` | number | none | Also reach it on `127.0.0.1`, at this port. Needs `port`. With `names = false` it takes the place of `port` there, for when that one is taken |
| `protocol` | `"tcp"`, `"udp"`, `"both"` | `"tcp"` | What the port carries |
| `env` | map | none | Its variables |
| `env_file` | path | none | A file of `NAME=value` lines, starting from the folder of `doze.hcl` |
| `command` | list | the image's | The arguments, or the program and its arguments. A list, never one string |
| `entrypoint` | list | the image's | The program |
| `ready` | [probe](#ready) | its port answers, or it runs | How doze knows it can be used. `exec` runs inside the container |
| `ready_timeout` | duration | `"120s"` | How long that may take |
| `sleep` | duration or `"never"` | `defaults.sleep` | How long it's unused before it sleeps. One with no port stays up unless you set this |
| `platform` | string | your computer's | `"linux/amd64"` or `"linux/arm64"` |
| `user` | string | the image's | The user to run as |
| `workdir` | path | the image's | The folder to run in, inside the container |
| `init` | true or false | `true` | Starts a small first process, so the program stops at once when asked |
| `trust_doze_ca` | true or false | `true` | Lets it trust the `https://` names that doze serves |
| `url` | [string](#url) | `http://` and its address | How a client reaches it |
| `shared` | true or false | `false` | One container for every project that asks for the same one. See [Sharing between projects](/docs/idea/sharing/) |
| `shared_name` | string | from the image: `postgres-18` | The name projects share it by. Small letters, digits and `-`, up to 63 |
| `port "name"` | block | none | [Another port](#more-ports) that you want to reach |
| `volume "name"` | block | none | Data that stays |
| `mount` | block | none | A folder of your computer |

It takes [`after`, `enabled`, `count` and `for_each`](#in-every-block) too, unless it's shared. It doesn't take `restart`, `watch`, `setup`, `on_ready`, `stop`, `console`, `domains` or a build.

### More ports

Some programs listen on more than one port: one for your code, and one for a web page, for instance. Give each further one a block with a name you choose:

```hcl
container "rabbitmq" {
  image = "rabbitmq:4-management"
  port  = 5672
  ready = tcp()
  url   = "amqp://app:app@$HOST:$PORT"

  port "web" {
    port = 15672
  }

  env = {
    RABBITMQ_NODENAME     = "rabbit@localhost"
    RABBITMQ_DEFAULT_USER = "app"
    RABBITMQ_DEFAULT_PASS = "app"
  }

  volume "data" {
    path = "/var/lib/rabbitmq"
  }
}
```

| In `port "name"` | Type | Default | What it does |
|---|---|---|---|
| `port` | number | required | The port the program inside listens on |
| `host_port` | number | none | As for the container: also at `127.0.0.1`, at this port |
| `protocol` | `"tcp"`, `"udp"`, `"both"` | `"tcp"` | What it carries |
| `url` | [string](#url) | `http://` and its address | How a client reaches it. A UDP port has none unless you write one |

- They share the container's name, each at its own number: `rabbitmq.shop.doze:5672` and `rabbitmq.shop.doze:15672`.
- A connection to any of them wakes the container and keeps it awake.
- **One of them can be the web page**, which opens at the plain name, `http://rabbitmq.shop.doze`. That's the port called `web`, if there is one. Otherwise it's the main port if that speaks http, and then the first of the others that does.
- In the file, write `container.rabbitmq.ports.web.url`. [`address`, `host` and `port`](/docs/reference/expressions/#reading-another-block) work too.
- The container is ready when its main port is. If nothing listens on one of the others, `doze status` says so.

The container needs a `port` of its own first. A name has small letters, digits and `-`, and can't be `main`. For the same number as both TCP and UDP, use one block with `protocol = "both"`. An app or a service has no such blocks: it opens further ports by itself.

### volume and mount

| In `volume "name"` | Type | Default | What it does |
|---|---|---|---|
| `path` | path | required | Where the program inside sees it, from the root |
| `read_only` | true or false | `false` | The program can't write there |

| In `mount` | Type | Default | What it does |
|---|---|---|---|
| `source` | path | required | The folder or file on your computer, starting from the folder of `doze.hcl` |
| `path` | path | required | Where the program inside sees it |
| `read_only` | true or false | `false` | The program can't write there |

```hcl
container "web" {
  image = "nginx:1"
  port  = 80

  mount {
    source    = "./public"
    path      = "/usr/share/nginx/html"
    read_only = true
  }
}
```

An empty `source` is an error. `doze init` writes a source that comes from an environment variable with a default such as `ASSETS-is-not-set`; as long as the variable isn't set, doze leaves the mount out and says so. A shared container's `source` must be a whole path, because the other projects are in other folders.

> A volume's name decides which data it is. Rename the volume and the container starts on an empty one. The old data stays, so putting the old name back brings it back.

## service

A program that isn't yours, run without an image. It takes what an [`app`](#app) takes, except `watch`, `direct`, `domains`, `cert` and `key`. These are its own, or work differently:

| Argument | Type | Default | What it does |
|---|---|---|---|
| `download` | URL or map | none | A `.tar.gz` or a single program, fetched once and written into `doze.lock` with its checksum. The command then runs in that folder unless you set `dir`. Zip files can't be used |
| `url` | [string](#url) | none | How a client reaches it |
| `console` | URL | none | Its web page. If that's on `127.0.0.1`, it also opens at the service's name without a port, and a visit there wakes the service |

`download` as a map gives an address for each kind of computer: `mac`, `mac_intel`, `linux`, `linux_arm`.

```hcl
locals {
  mailpit = "https://github.com/axllent/mailpit/releases/download"
}

service "mailpit" {
  download = {
    mac       = "${local.mailpit}/v1.35.0/mailpit-darwin-arm64.tar.gz"
    linux     = "${local.mailpit}/v1.35.0/mailpit-linux-amd64.tar.gz"
    linux_arm = "${local.mailpit}/v1.35.0/mailpit-linux-arm64.tar.gz"
  }

  run     = "./mailpit --smtp $HOST:$PORT --listen 127.0.0.1:8025"
  port    = 1025
  console = "http://127.0.0.1:8025"
}
```

## task

A command that runs to its end. It runs when a block that lists it in `after` starts, and only if there's a reason: it never ran, it failed last time, one of its `inputs` changed, one of its `outputs` is missing, or the data behind it was reset.

| Argument | Type | Default | What it does |
|---|---|---|---|
| `run` | string | required | The command, in a shell |
| `dir` | path | `defaults.dir` | The folder it runs in |
| `env` | map | none | Its variables |
| `env_file` | path | none | A file of `NAME=value` lines, starting from `dir` |
| `inputs` | list of patterns | none | Files that make it run again when they change. A running app with `watch` that waits for the task restarts too |
| `outputs` | list of paths | none | Files it makes. If one is gone, it runs again. Plain paths: no patterns, no `~` |
| `manual` | true or false | `false` | It runs only when you type `doze task` and its name |

It takes [`after`, `enabled`, `count` and `for_each`](#in-every-block). It has no port and doesn't sleep.

```hcl
task "seed" {
  run    = "npm run seed"
  manual = true
}
```

A task that nothing waits for, and that isn't `manual`, also runs only by hand. `doze lint` points that out. [Migrations and test data](/docs/guides/migrations-and-seeds/) shows the usual ways to use them.

## module

A module is a program made for doze. There are two, and the block says which:

```hcl
module kafka "events" {
  version = 4
}

module aws "cloud" {
  bucket "receipts" {}
}
```

These arguments are doze's, the same for both:

| Argument | Type | Default | What it does |
|---|---|---|---|
| `version` | number or string | the module's | Which version it behaves as. Write `version = 4` for `kafka`. `aws` has none |
| `port` | number | `kafka` 9092, `aws` 4566 | Where you reach it |
| `listen` | string | none | A whole address in place of `port`: `"127.0.0.1:9092"` or `"unix:/path"` |
| `sleep` | duration or `"never"` | `defaults.sleep` | How long it's unused before it sleeps |
| `routes` | true or false | `true` | `false`: its web pages are only on their own ports, not at its name |

It takes [`after`, `enabled`, `count` and `for_each`](#in-every-block). Everything else in the block belongs to the module, and has its own pages: [kafka](/registry/doze/kafka/) and [aws](/registry/doze/aws/). `doze modules docs kafka` prints the same in your terminal.

`version` isn't the module's release. That is chosen for you and kept in `doze.lock`: see [Modules and the lock file](/docs/idea/modules/).

## In every block

An app, a container, a module, a service and a task can all have these. A shared container can't.

| Argument | Type | Default | What it does |
|---|---|---|---|
| `after` | list | none | What this block [waits for](#after) |
| `enabled` | true or false | `true` | `false` keeps the block in the file and out of the run |
| `count` | number | none | That many copies, up to 10,000. They are named `worker_0`, `worker_1`, … and `count.index` is the number |
| `for_each` | map, or list of strings | none | A copy for each entry, named `api_eu`, `api_us`, … `each.key` and `each.value` hold the entry. Not together with `count` |

```hcl
app "worker" {
  for_each = {
    orders   = 2
    receipts = 1
  }

  run = "npm run worker -- --queue ${each.key} --jobs ${each.value}"
}
```

## after

A block already waits for whatever it reads from. `env = { DATABASE_URL = container.db.url }` starts `db` first, with nothing more to write. Use `after` for the rest.

| You write | It waits until |
|---|---|
| `task.migrate` | the task is done |
| `container.db` | it's ready. `ready(container.db)` and `healthy(container.db)` say the same |
| `started(app.api)` | it has started, ready or not |
| `lazy(container.mail)` | nothing. It isn't woken for this block, only when somebody connects to it |

```hcl
app "web" {
  run   = "npm run dev"
  port  = 5173
  after = [app.api, lazy(container.mail)]
}

app "api" {
  run  = "npm run api"
  port = 3000
}

container "mail" {
  image = "axllent/mailpit:v1.35"
  port  = 8025
}
```

Two blocks can't wait for each other. doze refuses the file and shows the whole circle: `dependency cycle: a → b → a`. More in [What starts first](/docs/idea/order/).

## ready

How doze decides that something can be used. Until then, connections wait.

| Probe | It's ready when |
|---|---|
| `tcp()` | its port takes a connection |
| `http("/healthz")` | a request for that path is answered with a 2xx or 3xx status. The path starts with `/` |
| `log("listening on")` | its output has that text |
| `exec("pg_isready -U app")` | the command ends without an error. For a container it runs inside it |

`tcp()` and `http()` need a `port`. Without a `ready`, doze waits for the port. With no port either, it waits a moment to see that the program stays up. Afterwards the check is repeated now and then and only noted: doze doesn't restart a program for failing it.

## restart

For apps and services: what happens when the program ends by itself.

| Argument | Type | Default | What it does |
|---|---|---|---|
| `policy` | string | `"on_failure"` | `"on_failure"` after an error, `"always"` after any end, `"no"` never |
| `backoff` | duration | `"1s"` | The wait before the first try. It doubles each time, up to 30 seconds |
| `max_retries` | number | `5` | Tries in a row before doze stops and waits for you. A minute of running starts the count again |

## url

How a client reaches a container or a service. Blocks that read `container.cache.url` get it, and so does `doze connect`.

```hcl
container "cache" {
  image = "valkey/valkey:9"
  port  = 6379
  url   = "redis://$HOST:$PORT/0"
}
```

- It starts with a scheme, such as `postgres://`.
- `$HOST` and `$PORT` stand for wherever doze listens. They're the only two names it knows, and `$$` is a plain dollar sign.
- Put a password through `urlencode()`, so characters such as `@` don't break the address.
- It needs a `port`, and can't read another block.

Write `$HOST`, not a host of your own. The address depends on `names`, and a fixed one can lead to the wrong place.

## variable

A value that can differ from one person or run to the next.

| Argument | Type | Default | What it does |
|---|---|---|---|
| `type` | [type](/docs/reference/expressions/#types) | any | What the value has to be |
| `default` | any value | none | Used when nobody gives one. Without it, a value is required |
| `description` | string | none | What it's for |
| `sensitive` | true or false | `false` | Never shown in messages, status or commands. You see `${var.password}` instead |

The first of these that has a value wins:

1. `--var name=value` on the command
2. the environment variable `DOZE_VAR_name`
3. a file ending in `.auto.doze.vars` beside `doze.hcl`
4. `default`

## locals

Names for values you'd otherwise repeat. They can use each other.

```hcl
locals {
  region = "eu-west-1"
  tags   = { project = "shop", region = local.region }
}
```

## output

| Argument | Type | Default | What it does |
|---|---|---|---|
| `value` | any value | required | What to print |
| `description` | string | none | What it is |
| `sensitive` | true or false | `false` | Hidden in the list. Set by itself when the value reads a sensitive variable |

`doze output` lists them, and `doze output api` prints one with nothing around it, for a script.

## tls

| Argument | Type | Default | What it does |
|---|---|---|---|
| `cert`, `key` | paths | doze makes them | The certificate. Both or neither |
| `required` | true or false | `false` | Refuse a client that doesn't use TLS |

This is for modules that take TLS connections through doze. Neither `kafka` nor `aws` does, so today the block changes nothing. For https on your apps, see [https and your own domains](/docs/guides/https-and-domains/).

## More than one file

| File | What doze does with it |
|---|---|
| `doze.hcl` | The project. Found in the current folder or the nearest one above it |
| `something.doze.hcl` beside it | Read together with it, as one file |
| `something.override.doze.hcl` | Changes blocks from the other files. It can set only `port`, `enabled`, `sleep` and `version`. Good for one person's differences: keep it out of git |
| `something.auto.doze.vars` | Values for variables, one `name = value` a line |
| `.env` | Read by the [`env()`](/docs/reference/expressions/#from-outside) function, for names your shell doesn't set |
| `doze.lock` | The exact modules and downloads. Written by doze; commit it |

`doze -c some/folder up` reads every `.hcl` file in that folder instead. One file can't include another by name.

An override, for somebody whose port 3000 is busy:

```text
# mine.override.doze.hcl
app "api" {
  port = 3100
}
```

## Durations and sizes

A duration is a number and a unit, in quotes: `"500ms"`, `"90s"`, `"10m"`, `"1h30m"`. There's no unit for a day; write `"24h"`. A size is a number and `B`, `KB`, `MB` or `GB`: `"10MB"`.

## If you know other words for it

doze recognises some words from other tools and answers with its own.

| You wrote | Write |
|---|---|
| `depends_on` | `after` |
| `command` in an app | `run` |
| `cwd` | `dir` |
| `health` | `ready` |
| `hooks` | `setup`, `on_ready` and `stop` |
| `run` in a container | `image`, and `command` to change what it runs |
| `dir` in a container | `workdir` |

An argument it doesn't know at all is an error that points at the line.

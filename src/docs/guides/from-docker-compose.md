---
title: Coming from Compose
lead: Turn a compose.yaml into a doze.hcl, with a list of what each line becomes and what isn't carried over.
---

In the folder with your Compose file:

```sh
$ doze init --dry-run
Found in this project:
  container db             compose.yaml has a postgres service
  container cache          compose.yaml has a valkey/valkey service
  …
  dry run: nothing was written · doze init writes this
```

`doze init` reads the file, writes a `doze.hcl` beside it, and says what it couldn't carry. `--dry-run` shows you all of it first. Your Compose file isn't changed, and it goes on working.

## Do you need to?

Not always. doze's container engine also runs Compose itself, so `docker compose up` works with the file as it is. [Compose on doze's engine](/docs/containers/compose/) is about that.

| Stay with the Compose file when | Write a doze.hcl when |
|---|---|
| your whole project runs in containers, and you like it so | your own code should run on your computer, not in a container |
| you need a build, networks or scaling | you want each part to have a name and to sleep by itself |
| the file is shared with people who don't use doze | you want tasks that run when their files change |

You can do both: keep `compose.yaml` for others, and commit `doze.hcl` beside it.

## The one big difference

Compose runs your code in a container too, so you build an image. doze runs **your code on your computer**, and only the things you didn't write in containers.

```text
 Compose                        doze
 ┌ container ┐ ┌ container ┐    your code    ┌ container ┐
 │ your code │ │ postgres  │    npm run dev  │ postgres  │
 └───────────┘ └───────────┘                 └───────────┘
```

So a service with `build:` isn't carried over. doze says so:

```text
compose.yaml builds api from this project's code, and doze builds no
image: write it as an app, with the command that runs it
```

Take the command you'd type yourself, and bring the service's `environment` along, with doze's addresses in place of the fixed ones:

```hcl
app "api" {
  dir  = "api"
  run  = "npm run dev"
  port = 3000

  env = {
    DATABASE_URL = container.db.url
    REDIS_URL    = container.cache.url
  }
}

container "db" {
  image = "postgres:17"
  port  = 5432
  ready = exec("pg_isready -h 127.0.0.1 -U shop")
  url   = "postgres://shop:shop@$HOST:$PORT/shop?sslmode=disable"

  env = {
    POSTGRES_USER     = "shop"
    POSTGRES_PASSWORD = "shop"
    POSTGRES_DB       = "shop"
  }

  volume "db-data" {
    path = "/var/lib/postgresql/data"
  }
}

container "cache" {
  image = "valkey/valkey:9"
  port  = 6379
  ready = exec("valkey-cli ping | grep -qE 'PONG|NOAUTH'")
  url   = "redis://$HOST:$PORT"

  volume "data" {
    path = "/data"
  }
}
```

There's no bind mount for your code any more, no second `node_modules`, and no rebuild after a change. A block for each language is in [Run your code](/docs/guides/run-your-code/).

If you have to run your own image, build it and use it by its name: `docker build -t shop-api .` on doze's engine, then `image = "shop-api"` in a `container`.

## What each key becomes

| Compose | doze.hcl |
|---|---|
| a service with `image` | a [`container`](/docs/reference/doze-hcl/#container). A Kafka or AWS image that a doze module can stand in for becomes that `module` |
| `ports: ["5432:5432"]` | `port = 5432` |
| `ports: ["8081:8080"]` | `port = 8080` and `host_port = 8081` |
| a second port, as in `"8025:8025"` | a [`port "web"`](/docs/reference/doze-hcl/#more-ports) block, when it's a web page doze knows. Otherwise its number is its name, as in `port "port-53"` |
| `expose` | `port`, if nothing better is known |
| `environment` | `env` |
| `${NAME}`, `${NAME:-x}` | `env("NAME")`, `env("NAME", "x")` |
| `db` as a host name inside a value | `container.db.host`, `.address` or `.url` |
| `env_file` | `env_file`. The first one, if there are several |
| `command`, `entrypoint` | the same, as lists |
| a named volume | a [`volume`](/docs/reference/doze-hcl/#volume-and-mount) of the block |
| a folder, `./conf:/etc/x:ro` | a `mount` |
| `healthcheck.test` | `ready = exec("…")` |
| `depends_on` | `after = [container.db]`, whether plain or `service_healthy` |
| `depends_on` with `service_started` | `after = [started(container.db)]` |
| `profiles` | `enabled = false` |
| `secrets`, `configs` from files | read-only mounts, in `/run/secrets` for secrets |
| `user`, `working_dir`, `platform`, `init` | `user`, `workdir`, `platform`, `init` |

doze reads one file: `compose.yaml`, `compose.yml`, `docker-compose.yaml` or `docker-compose.yml`, with `.env` for the variables in it. It doesn't read an override file or what `include` and `extends` name. For those, let Compose put it all together first:

```sh
docker compose config > compose.full.yaml
```

and run `doze init` in a folder where that is the `compose.yaml`.

## What isn't carried over

| | What to do instead |
|---|---|
| `build` | an `app`, as above |
| `restart` | nothing. A container is started again when somebody needs it |
| `networks`, `links`, `hostname`, `network_mode` | nothing. Every block has a name that the others can use |
| a range of ports, `7000-7010:7000-7010` | a [`port`](/docs/reference/doze-hcl/#more-ports) block for each one you need |
| `deploy`, `scale` | `count = 3` on the block makes copies |
| `service_completed_successfully` | a [`task`](/docs/guides/migrations-and-seeds/). A block waits for a task to end, not for a container |
| a volume two services share | each gets its own. For files both need, use a `mount` in both |
| the Docker socket as a mount | not mounted; the block needs another way |
| `tmpfs` | the folder is there, but not in memory |
| `labels`, `logging`, `ulimits`, `cap_add` and the rest | left out |

doze names each one it left out, on the screen and as a comment above the block:

```text
search: not carried over from compose.yaml: restart
search: set in .env, or where doze runs: SEARCH_KEY
search: port 9600-9610:9600-9610 is not carried over: doze reads one
number, not a range or a variable nothing sets
```

## Your data

The new volumes **start empty**. doze keeps volumes of its own and doesn't touch Compose's. To bring the data along, copy it with the database's own tools while both are there:

```sh
docker compose up -d db
docker compose exec -T db pg_dump -U shop shop > shop.sql
docker compose down
doze up
doze connect db < shop.sql
```

`docker compose down` without `-v` keeps the old volumes, so nothing is lost until you delete them yourself.

## The commands you know

| Compose | doze |
|---|---|
| `docker compose up -d` | `doze up` |
| `docker compose up` | `doze up -f`, which follows the logs. Ctrl-C stops following, not the project |
| `docker compose down` | `doze down` |
| `docker compose down -v` | `doze reset db`, one block at a time |
| `docker compose ps` | `doze status` |
| `docker compose logs -f api` | `doze logs -f api` |
| `docker compose exec db psql` | `doze connect db` |
| `docker compose exec db sh` | `doze containers exec -it shop-db sh` |
| `docker compose restart api` | `doze restart api` |
| `docker compose run --rm api npm test` | `doze run --env -- npm test` |
| `docker compose --profile tools up` | `doze up --var tools=true`, with the block below |
| `docker compose pull` | nothing. An image is fetched when it isn't there yet |

A profile becomes a variable that turns blocks on:

```hcl
variable "tools" {
  type    = bool
  default = false
}

container "admin" {
  image   = "adminer:5"
  port    = 8080
  enabled = var.tools
}
```

## After the change

1. `doze lint` checks the file without starting anything.
2. Stop the Compose project, so that its ports are free.
3. `doze up`, then `doze status`.
4. Look for addresses that were written by hand. `localhost:5432` in your code or in `.env` leads nowhere now. Take them from `doze.hcl`, as in the block above, or add `host_port = 5432` to the database if something outside the project needs that address.

---
title: Run your code
lead: Your own programs run as they do now, with the command you already type. This page has a working block for each common language, and what to do about reloading, building and background workers.
---

A program of yours is an `app` block. It needs the command that starts it and, if people or other programs connect to it, a port.

```hcl
stack = "shop"

app "api" {
  run   = "node --watch server.js"
  port  = 3000
  ready = http("/health")
}
```

There's no image to build and nothing to install in your code. doze runs the command in the folder that holds `doze.hcl`, with the tools on your computer.

## The one thing your program has to do

doze holds port 3000 itself, so that it can listen while your program is asleep. Your program gets a private port instead, in the variable `PORT`, and the address to listen on in `HOST`.

```text
 a browser ──▶ api.shop.doze:3000 ──▶ 127.0.0.1:$PORT
               doze listens here      your program listens here
```

So the program has to **listen on `$PORT`**. Many frameworks do that already. For the rest there are three ways, and you only need one:

| Your program | Write |
|---|---|
| reads `PORT` | nothing more |
| takes a flag | `run = "vite --port $PORT --host $HOST"` |
| reads a variable of another name | `run = "API_PORT=$PORT node server.js"` |

The `run` line goes through a shell, so `$PORT`, `&&` and pipes work in it. They don't work inside `env`: a value there is passed on as it's written.

> If a program ignores `$PORT`, it starts but never becomes ready. doze looks at what it does listen on and tells you: “api listens on :3000, not on $PORT (52114) that doze gave it”.

When a program can't be told its port at all, write `direct = true` beside `port`. The program then binds the port itself. doze can't wake or sleep it in that case, because it isn't in between.

## Node.js

```js
const port = process.env.PORT ?? 3000;
const host = process.env.HOST ?? "127.0.0.1";
app.listen(port, host);
```

With those defaults the program also runs without doze, as before.

```hcl
app "api" {
  dir   = "api"
  run   = "npm run dev"
  port  = 3000
  ready = http("/health")
  after = [task.install]

  env = {
    NODE_ENV = "development"
  }
}

task "install" {
  dir    = "api"
  run    = "npm ci"
  inputs = ["package.json", "package-lock.json"]
}
```

`npm run dev` can be anything your `package.json` has: `node --watch`, `nodemon`, `tsx watch`, `nest start --watch`. The `install` task runs the first time, and again when the lock file changes. For Vite, Next.js and other front ends, see [Web front ends](/docs/guides/frontends/).

## Bun

`Bun.serve` uses `PORT` by itself when you give it no port.

```hcl
app "api" {
  run   = "bun --watch src/index.ts"
  port  = 3000
  ready = http("/health")
  after = [task.install]
}

task "install" {
  run    = "bun install --frozen-lockfile"
  inputs = ["package.json", "bun.lock"]
}
```

## Python

Run the program from the project's own virtual environment. Python holds back what it prints when it isn't writing to a terminal, so set `PYTHONUNBUFFERED` and the log shows each line as it happens.

```hcl
app "api" {
  dir   = "api"
  run   = ".venv/bin/uvicorn main:app --reload --host $HOST --port $PORT"
  port  = 8000
  ready = http("/health")
  after = [task.install]

  env = {
    PYTHONUNBUFFERED = "1"
  }
}

task "install" {
  dir     = "api"
  run     = "uv sync --frozen"
  inputs  = ["pyproject.toml", "uv.lock"]
  outputs = [".venv/bin/python"]
}
```

| Framework | The `run` line |
|---|---|
| FastAPI, Starlette | `.venv/bin/uvicorn main:app --reload --host $HOST --port $PORT` |
| Flask | `.venv/bin/flask --app shop run --debug --host $HOST --port $PORT` |
| Django | `.venv/bin/python manage.py runserver $HOST:$PORT` |
| Gunicorn | `.venv/bin/gunicorn --reload -b $HOST:$PORT shop.wsgi` |

Without `uv`, the install task is `python3 -m venv .venv && .venv/bin/pip install -r requirements.txt`, with `inputs = ["requirements.txt"]`.

Django answers only host names it knows. Add `".doze"` to `ALLOWED_HOSTS` in your development settings.

## Go

The short way:

```hcl
app "api" {
  run           = "go run ./cmd/api"
  watch         = ["go.*", "**/*.go"]
  port          = 8080
  ready         = http("/health")
  ready_timeout = "3m"
}
```

`go run` checks every package each time the program wakes. Once a program sleeps and wakes a lot, build it in a task and run what was built. Then a wake is only a start:

```hcl
app "api" {
  run   = ".doze/bin/api"
  watch = ["go.*", "**/*.go"]
  port  = 8080
  ready = http("/health")
  after = [task.build-api]
}

task "build-api" {
  run     = "go build -o .doze/bin/api ./cmd/api"
  inputs  = ["go.*", "**/*.go"]
  outputs = [".doze/bin/api"]
}
```

Save a `.go` file and the task builds again, then the app restarts. `.doze/` keeps itself out of git. In the program, listen on `os.Getenv("HOST") + ":" + os.Getenv("PORT")`.

## Rust

The same shape. The first build can be long, and a task may take the time it needs.

```hcl
app "api" {
  run   = "target/debug/api"
  watch = ["Cargo.*", "src/**/*.rs"]
  port  = 8080
  ready = http("/health")
  after = [task.build-api]

  env = {
    RUST_LOG = "info"
  }
}

task "build-api" {
  run     = "cargo build --bin api"
  inputs  = ["Cargo.*", "src/**/*.rs"]
  outputs = ["target/debug/api"]
}
```

In a workspace, list the other crates' folders in both lists too.

## Java and Kotlin

Spring Boot reads `SERVER_PORT`:

```hcl
app "api" {
  run           = "SERVER_PORT=$PORT ./mvnw spring-boot:run"
  watch         = ["pom.xml", "src/main/**/*"]
  port          = 8080
  ready         = http("/actuator/health")
  ready_timeout = "3m"

  env = {
    SPRING_DATASOURCE_URL = "jdbc:postgresql://${container.db.address}/app"

    SPRING_DATASOURCE_USERNAME = "app"
    SPRING_DATASOURCE_PASSWORD = "app"
  }
}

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
```

A JDBC address has a form of its own, so it's put together from `container.db.address`, which is the host and port.

| Tool | The `run` line |
|---|---|
| Gradle and Spring Boot | `SERVER_PORT=$PORT ./gradlew --no-daemon bootRun` |
| Quarkus | `./mvnw quarkus:dev -Dquarkus.http.host=$HOST -Dquarkus.http.port=$PORT` |

`--no-daemon` matters: Gradle otherwise leaves a process behind that keeps its memory after your program sleeps.

`http("/actuator/health")` needs Spring's Actuator. Without it, leave `ready` out: doze then waits until the port answers.

## Ruby

```hcl
app "web" {
  run   = "bin/rails server -b $HOST -p $PORT"
  port  = 3000
  ready = http("/up")
  after = [task.install]
}

task "install" {
  run    = "bundle install"
  inputs = ["Gemfile", "Gemfile.lock"]
}
```

Rails reloads your code itself, so it needs no `watch`. In development it answers only host names it knows: add `config.hosts << ".doze"` to `config/environments/development.rb`. For Sinatra or plain Rack, use `bundle exec rackup -o $HOST -p $PORT`.

## PHP

```hcl
app "web" {
  run   = "php artisan serve --host=$HOST --port=$PORT --no-reload"
  port  = 8000
  after = [task.install]
}

task "install" {
  run    = "composer install"
  inputs = ["composer.json", "composer.lock"]
}
```

> Keep `--no-reload` with Laravel. When there's a `.env` file, `artisan serve` without it drops the variables it was given, and the ones from `doze.hcl` never reach your code. Your PHP files are still read fresh for each request.

Without a framework: `php -S $HOST:$PORT -t public`.

## Anything else

If it starts from a terminal, it runs here.

| | The `run` line |
|---|---|
| Deno | `deno run -A --watch main.ts`, with `Deno.env.get("PORT")` in the code |
| Phoenix | `mix phx.server`, which reads `PORT` |
| ASP.NET | `dotnet run --no-launch-profile -- --urls http://$HOST:$PORT` |
| A folder of files | `python3 -m http.server --bind $HOST --directory public $PORT` |

A program you install or download, and don't write yourself, is a `service`. It takes the same lines. [Email](/docs/guides/email/) has one.

## Reload when a file changes

Use your framework's own reloading when it has some. It's faster, because it knows what changed. That's `node --watch`, `bun --watch`, `uvicorn --reload`, and the servers of Vite, Django, Rails and Laravel.

For everything else there's `watch`, a list of file patterns. doze restarts the app when a matching file changes:

```hcl
app "api" {
  run   = "node server.js"
  watch = ["src/**/*.js", "config/*.json"]
  port  = 3000
}
```

- `*` stays in one folder, `**` goes into folders below, `?` is one character.
- The patterns are read from the app's `dir`.
- doze looks once a second, and only while the app is awake. After a quiet minute it looks a little less often, so the first save after a break may take a few seconds.
- An app with `watch` also restarts when the `inputs` of a task it waits for change, after that task has run again.
- The programs that use this one restart with it.

Don't use both. Two reloaders restart the program twice.

## Workers with no port

A program that takes jobs from a queue, or reads from Kafka, has nothing to listen on. Leave out `port`:

```hcl
app "mailer" {
  run   = "node worker.js"
  watch = ["worker.js"]
  ready = log("consuming")

  env = {
    KAFKA_BROKERS = module.kafka.address
  }
}

module kafka "kafka" {
  version = 4
}
```

`ready = log("consuming")` means it's ready once it has printed that word. Without it, a worker counts as ready when it has run for a moment without stopping.

> **A worker doesn't sleep.** Sleep works because a connection can wake the program again. Nobody connects to a worker: it connects out and waits. doze can't wake one for a new message yet, so it stays running. So does everything it uses, because an awake program holds what it needs.

If a worker also has a port, for a health check perhaps, doze would put it to sleep, and messages would pile up unread. Write `sleep = "never"` in its block.

To keep your memory for something else:

| You want | Do |
|---|---|
| to start without it today | `doze up web api`, naming only what you need |
| it out of the way for now | `doze off mailer`, and `doze on mailer` later |
| it never to start on your computer | `enabled = false` in [a file of your own](/docs/guides/with-your-team/#one-persons-differences) |

The common workers, for the `run` line:

| | |
|---|---|
| Celery | `.venv/bin/celery -A shop worker` |
| Sidekiq | `bundle exec sidekiq` |
| Laravel | `php artisan queue:listen`, which reads your code fresh for each job |
| BullMQ, kafkajs | `node --watch worker.js` |

## Asleep means stopped

When an app sleeps its process has ended. For most web programs that changes nothing. Three things are worth knowing:

- **What it kept in memory is gone.** Sessions, counters and caches start empty. Keep them in a database or a cache, or write `sleep = "never"`.
- **Its timers stop.** A job that runs every five minutes doesn't, while the program sleeps. Put it in a program that stays awake.
- **An open connection keeps it awake.** That includes a WebSocket from a browser tab you forgot.

`sleep = "15m"` gives one app longer. What wakes things and what holds them awake is in [Sleeping and waking](/docs/idea/sleep/).

## When a program crashes

doze starts it again after a second, then waits longer each time. After five quick failures it stops trying and says so; `doze restart api` tries again. A program that ends without an error isn't started again, unless you ask:

```hcl
app "worker" {
  run = "node worker.js"

  restart {
    policy      = "always"
    backoff     = "2s"
    max_retries = 10
  }
}
```

To find out why, see [Logs and debugging](/docs/guides/logs-and-debugging/). Every argument an `app` takes is in the [doze.hcl reference](/docs/reference/doze-hcl/).

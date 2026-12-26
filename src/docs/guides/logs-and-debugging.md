---
title: Logs and debugging
lead: Find out why something is awake, asleep or broken, read what it printed, and stop it at a breakpoint.
---

Three commands answer most questions:

```sh
doze status        # what is up, and what isn't
doze why api       # why this one is as it is
doze logs api      # what it printed
```

## What each program printed

```sh
$ doze logs api
09:15:00 [setup] migrated 3 files
09:15:01 listening on :8080
09:15:05 GET /products 200 4ms
09:15:09 err slow query: 812ms
```

`err` marks a line written to standard error. Name several, or none for all, and they're put together by time:

```sh
$ doze logs api worker db
09:15:00 api    │ [setup] migrated 3 files
09:15:01 api    │ listening on :8080
09:15:02 db     │ postgres: database system is ready to accept…
09:15:03 worker │ consuming orders
09:15:07 worker │ err kafka: connection refused
```

| | |
|---|---|
| `doze logs -f` | everything, as it's written. Ctrl-C to stop looking |
| `doze logs api --run -1` | the run before this one: what it said before it crashed |
| `doze logs api --since 10m` | the last ten minutes |
| `doze logs api -n 50` | the last 50 lines. It's 200 if you don't say |
| `doze logs --json api` | for a program to read |

The logs are there while the program sleeps, after a crash, and after `doze down`. doze keeps the last five runs of each block, up to 10 MB. `log_runs` and `log_size` in [`defaults`](/docs/reference/doze-hcl/#defaults) change that.

A line that's missing is often still inside the program. Many hold their output back when they aren't writing to a terminal. For Python set `PYTHONUNBUFFERED = "1"`; for Ruby, `$stdout.sync = true`.

## Why is it awake?

```sh
$ doze why cache
cache is dozing
  sleeps in 4:12
  09:02:11 woke (a connection)
  09:02:12 ready in 1.24s
  last stop: 08:55:00 went to sleep (idle)
  no restarts
```

“Dozing” means up and quiet, with its time running out. When something holds it, the second line says what:

| It says | So |
|---|---|
| `2 connections` | somebody is connected: a browser tab, a database window, an app that keeps its connections open |
| `api needs it` | `api` is awake and uses it. Ask `doze why api` |
| `pinned awake` | you typed `doze pin`. `doze pin --off cache` lets go |
| `runs until stopped` | it has no port, or says `sleep = "never"` |
| `sleeps in 1:20` | nothing holds it |

Follow the chain to its end, and it's nearly always a forgotten browser tab or a worker. `doze status --graph` draws who needs whom.

## Why did it wake?

The same command shows it. `woke (a connection)` means something connected to its address: often a monitoring tool, an editor's database plugin, or a page left open that asks for news every few seconds. `woke (api needed it)` means it was woken for another block.

## Why won't it start?

```sh
$ doze why worker
worker is crashing
  try 2 of 5 · next in 4s
  last stop: 09:14:00 crashed: exited with status 1
  restarted 2 times
```

Then `doze logs worker`. What to look for:

| The message | What it means |
|---|---|
| `exited with status 1` | the program gave up. Its last lines say why |
| `exited with status 127` | the shell didn't find the command. Is it installed, and is `dir` right? |
| `did not become ready within 1m0s` | it runs, and its `ready` check doesn't pass. See below |
| “listens on :3000, not on $PORT” | [tell it its port](/docs/guides/run-your-code/#the-one-thing-your-program-has-to-do) |
| `env_file … does not exist` | `cp .env.example .env` |
| a port “is held by …” | another program has it. The message names it |
| `gave up after 5 restarts` | doze has stopped trying. Fix it, then `doze restart worker` |

**It never becomes ready.** Three usual reasons: it listens on another port, the path in `ready = http("/health")` doesn't answer with success, or it really is slow. For the last one, `ready_timeout = "3m"`. A program that's late isn't stopped. It goes on, and is ready when it's ready.

**It works in your terminal and not here.** The difference is nearly always the environment. doze runs `sh`, not your `zsh` with its settings, and has the variables of the shell it was started from. Compare: `run = "env | sort && npm run dev"`.

For the errors with a `DZ` number, there's [a list](/docs/reference/errors/).

## Look inside

```sh
doze connect db                          # the database's own prompt
doze containers exec -it shop-db sh      # a shell in the container
doze url db                              # its address, for another tool
doze url rabbitmq.web                    # and of its second port
doze run --env -- npm run console        # your tool, with the addresses
```

`doze open` shows the project in the app, with the memory and connections of each part. `doze open --console kafka` opens a module's own pages: the messages in a topic, the files in a bucket. It does the same for a container that has a web page, such as RabbitMQ's.

## Stop at a breakpoint

Your code runs on your computer, not in a container, so a debugger attaches without port forwarding or path mapping. Let the program open its debugging port, and connect your editor to that.

```hcl
app "api" {
  run  = "node --watch --inspect=127.0.0.1:9229 server.js"
  port = 3000
}
```

| | The `run` line | Attach to |
|---|---|---|
| Node.js | `node --inspect=127.0.0.1:9229 server.js` | 9229 |
| Bun | `bun --inspect=127.0.0.1:6499 server.ts` | the address it prints |
| Python | `.venv/bin/python -m debugpy --listen 127.0.0.1:5678 -m uvicorn main:app --host $HOST --port $PORT` | 5678 |
| Go | `dlv debug ./cmd/api --headless --listen=127.0.0.1:2345 --accept-multiclient --continue` | 2345 |
| Java | `java -agentlib:jdwp=transport=dt_socket,server=y,suspend=n,address=127.0.0.1:5005 -jar api.jar` | 5005 |

In VS Code:

```json
{
  "type": "node",
  "request": "attach",
  "name": "api",
  "port": 9229,
  "restart": true
}
```

- The debugging port is the program's own. doze isn't in front of it, so connecting there doesn't wake the app, and doesn't keep it awake either. While you debug: `doze pin api`.
- Stopped at a breakpoint, the app doesn't answer. doze doesn't mind: it doesn't restart a program for that. Whoever called it may run out of patience.
- To catch something at the very start, use `--inspect-brk`, or `suspend=y` for Java, and a longer `ready_timeout`.
- To use this only sometimes, put it behind a variable: `run = var.debug ? "node --inspect server.js" : "node server.js"`.

**Or start it from your editor.** Take the app out of doze's hands with `doze off api`, write the addresses to a file with `doze env --dotenv > .env.doze`, and let your editor's launch settings read it. Everything else goes on as before, but other blocks can't reach this one through its doze address until `doze on api`.

## See the traffic

To see what your app asks the database, turn it on in the database. For Postgres, add `command = ["postgres", "-c", "log_statement=all"]` to the block, and `doze logs -f db` shows every query. For Valkey, `doze connect cache` and type `MONITOR`.

## When it's doze itself

`doze doctor` checks your computer and says what to do about each thing it finds. If it's still wrong, `doze bug` writes versions, the shape of your project and recent logs to a file, which you can read before you send it. See [When something's wrong](/docs/help/problems/) and [Report a problem](/docs/help/report-a-problem/).

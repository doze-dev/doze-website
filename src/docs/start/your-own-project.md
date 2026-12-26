---
title: A project you have
lead: doze reads your project and writes the first version of its file. You read it, fix what it got wrong, and start.
---

You don't have to change your code to try doze, and you don't have to give up the way you run it now. doze adds one file. If you don't like it, delete the file.

## Let it write the file

In your project's folder:

```sh
$ doze init
Found in this project:
  app       tea            package.json has a dev script
  container db             package.json depends on pg
  container cache          package.json depends on ioredis
  task      migrate        Makefile has a migrate target
  task      seed           Makefile has a seed target

✓ wrote doze.hcl
  next: read it   ·   doze lint   ·   doze up
```

Each line says what it found and why it thinks so. Nothing has started, and no other file has changed. To see the result without writing anything, use `doze init --dry-run`.

In the app it's the same: drop the folder on the window and choose to set it up from the project.

## What it reads

| It finds | It writes |
|---|---|
| `package.json` with a `dev`, `start` or `serve` script | An `app` that runs the script, with bun, pnpm, yarn or npm, whichever your lock file is from |
| `go.mod` and Go programs, at the top or in `cmd/` | An `app` for each |
| Libraries for a database, a cache, Kafka or AWS, in Node, Go, Python or Rust | The `container` or `module` it would talk to |
| A Compose file | A `container` for each service with an image |
| `migrate`, `seed`, `setup` and similar targets in a Makefile | A `task` for each. Seeds only run when you ask |
| `.env` | `env_file`, so your program gets it |

It reads files. It doesn't run your code to find out more, and nothing is sent anywhere.

What it doesn't guess: how a Python or a Rust program is started. You add that `app` yourself; [Run your code](/docs/guides/run-your-code/) has one for each language.

## Read what it wrote

This is the app it wrote for the example above:

```hcl
app "tea" {
  run      = "npm run dev"
  port     = 8080
  env_file = ".env"

  env = {
    DATABASE_URL = container.db.url
    REDIS_URL    = container.cache.url
  }

  after = [task.migrate]
}
```

Four things are worth checking, because they're where a guess is most often wrong.

### The port

doze listens on `port`, and gives your program a different, private one in `$PORT`. That's how it can answer while your program is asleep. So your program has to listen on `$PORT`.

Most frameworks do. If yours has the port written in the code, either read `PORT` there, or pass it in the command:

```hcl
app "web" {
  run  = "npx vite --port $PORT --strictPort"
  port = 5173
}
```

If a program listens somewhere else, doze waits a minute, then tells you which port it did use.

### The addresses

`DATABASE_URL = container.db.url` replaces the address in your `.env`: what's in `env` wins over `env_file`. That's usually what you want, since `.env` points at the database you ran before. If your program uses another name for it, such as `PG_URL`, change it here.

### What a task needs

A task gets only what you give it. If your migration connects to the database, tell it where, as you do for the app:

```hcl
task "migrate" {
  run    = "make migrate"
  inputs = ["migrations/*.sql"]

  env = {
    DATABASE_URL = container.db.url
  }
}
```

`doze init` doesn't write that `env`, so this is a common first fix. It also makes the migration wait for the database. `inputs` says which files it depends on: with it, the migration runs again when one of them changes, and not otherwise.

### Versions

It chooses a recent database, such as `postgres:18`. If your servers run 16, change that before there's data in it: write `postgres:16` in the `image` line, and `/var/lib/postgresql/data` as the volume's `path`. Up to 17, Postgres keeps its data there.

## Start it

```sh
$ doze lint
✓ doze.hcl is valid: 1 app, 2 tasks, 2 containers
$ doze up
```

To start with one part and what it needs, name it: `doze up tea`. To see the plan first, `doze up --dry-run`.

When something doesn't come up, `doze logs <name>` has what it printed and `doze why <name>` has what doze did about it.

## If you use Compose

`doze init` reads `compose.yaml` too. Services with an `image` become containers, with their ports, variables, volumes and commands. It tells you about each thing that needs a decision from you:

- **A service with `build`** is your own code. Write it as an `app` and run it directly, without an image.
- **Volumes start empty.** Your old data stays with Docker. Copy it over with the database's own tools if you want it.
- **Passwords** it finds are read from your environment or `.env` with `env("DB_PASSWORD")`, not copied into the file.

You can also leave your Compose file as it is, and run it on doze's container engine. [Coming from Compose](/docs/guides/from-docker-compose/) explains both ways and when to use which.

## Add things later

`doze.hcl` is a file you write in, like your code. When the project needs a cache, a queue or an inbox for test mail, find it in the [recipes](/recipes/), copy its block to the end of the file, and give your app the line that's shown with it. For anything that has no recipe, write a [container](/docs/reference/doze-hcl/#container) with its image.

Then `doze lint`, and `doze up` starts what's new.

If there already is a `doze.hcl`, `doze init` won't touch it. `doze init --force` overwrites it.

## What to commit

Commit `doze.hcl`, and `doze.lock` if there is one. Add `.doze/` to `.gitignore`: it's a record of what has run on your computer. The next person clones the project and runs `doze up`. See [With your team](/docs/guides/with-your-team/).

## Next

[One file](/docs/idea/one-file/) explains the whole of `doze.hcl` on a page.

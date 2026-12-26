---
title: Run and build
lead: The everyday commands. Start a container, look at it, get inside it, stop it, and build an image of your own.
---

Everything here works with `docker` as well. `dzc` is shorter to read, and it knows about sleep. With doze installed, type `doze containers` in place of `dzc`.

## Run one

```sh
$ dzc run -d -p 8088:80 --name web nginx:alpine
  ✓ create  web
  ✓ start   awake
  ╭─ web ──────────────────────────╮
  │ open     http://localhost:8088 │
  │ sleeps   not by itself         │
  │ logs     dzc logs -f web       │
  │ stop     dzc stop web          │
  ╰────────────────────────────────╯
```

If the image isn't on your computer yet, it's pulled first. Reading the command from left to right:

- `-d` runs it in the background. Without it, the container's output fills your terminal, Ctrl-C reaches the program, and `dzc` ends with the program's own exit code.
- `-p 8088:80` makes port 80 of the container answer on port 8088 of your computer. The first number is yours.
- `--name web` is what you'll call it from now on. Leave it out and the engine picks a name.

If the port is taken, `dzc` says which container or program has it and suggests a free one.

To run a command once and leave nothing behind:

```sh
$ dzc run --rm alpine echo hello
hello
```

And for a shell in a fresh Linux, `-it` gives it your keyboard and a terminal:

```sh
$ dzc run --rm -it alpine sh
```

Ctrl-P then Ctrl-Q leaves such a container running and gives you your terminal back.

### Every option of `run`

| Option | What it does |
|---|---|
| `-d`, `--detach` | Run in the background |
| `-i`, `--interactive` | Send it what you type |
| `-t`, `--tty` | Give it a terminal |
| `--rm` | Remove it when it ends, with its unnamed volumes |
| `--name <name>` | Its name |
| `-p`, `--publish <port>` | `8088:80`, `127.0.0.1:8088:80`, or `5353:53/udp` |
| `-e`, `--env <var>` | `NAME=value`, or only `NAME` to pass on this shell's value |
| `-v`, `--volume <mount>` | `orders:/data`, `/a/folder:/data`, or `/data`; add `:ro` to only read |
| `-l`, `--label <k=v>` | A label, such as [`dev.doze.sleep=120`](/docs/containers/labels/) |
| `-w`, `--workdir <dir>` | The folder it starts in |
| `-u`, `--user <user>` | The user it runs as |
| `--entrypoint <program>` | Another program than the image's own |

`-p`, `-e`, `-v` and `-l` can be given more than once.

That's the whole list. For a memory limit, a restart policy, a network, an env file or anything else, use `docker run`. It's the same engine, so `dzc` shows the container all the same.

## See what you have

```sh
$ dzc
   doze containers    ● 1 awake
      NAME  STATE  IMAGE         ADDRESS         MEM    IN STATE
  ●   web   awake  nginx:alpine  localhost:8088  13 MB  2s
```

The list shows what is running or asleep. `dzc -a` adds the ones that have ended. Containers of a Compose project are grouped under its name. A sleeping one shows its memory in brackets: that much was given back.

Looking never wakes anything. For a screen that stays open and follows along, there's [the terminal view](/docs/containers/the-terminal-view/).

| Command | Shows |
|---|---|
| `dzc logs web` | What it printed. `-f` follows, `-n 50` starts at the last 50 lines, `-t` adds times. Works while it's asleep, too. |
| `dzc inspect web` | Everything the engine knows about it, as JSON |
| `dzc images` | The images you have |
| `dzc status` | The engine: its state, its disk, where `docker` points. `-w` keeps it on screen. |

## Get inside

```sh
$ dzc exec -it web sh
```

`exec` runs a command in a container that's already running. If it's asleep, that wakes it. `-e` sets a variable, `-w` a folder and `-u` a user, as for `run`.

To open a web page a container serves:

```sh
$ dzc open web
```

For something that isn't a web page, such as a database, `dzc open` prints its address and a line to connect with. `--url` only prints, for scripts.

## Stop, start, remove

| Command | What it does |
|---|---|
| `dzc stop web` | Ends it. It stays ended until you start it. `-t 30` gives it 30 seconds to finish. |
| `dzc start web` | Starts it again, or wakes it if it's asleep |
| `dzc restart web` | Both |
| `dzc sleep web` | Ends it for now. [The next connection wakes it.](/docs/containers/sleep/) |
| `dzc rm web` | Removes it. `-f` ends it first, and is needed for one that's asleep. `-v` removes its unnamed volumes as well. |

Each takes several names. If one of them fails, the rest still happen, and the command ends with the first failure's code.

A name can also be the first characters of the container's id, four or more.

> A container that belongs to a doze project is run by that project. `dzc` won't stop or sleep it from outside; it tells you what to type instead, such as `doze sleep db`.

## Images

```sh
$ dzc pull postgres:18
```

You rarely need this, because `run` pulls what's missing. Images come from Docker Hub unless the name starts with another registry, such as `ghcr.io/…`.

`dzc` can't sign in to a registry. For a private image:

```sh
$ docker login ghcr.io
$ docker pull ghcr.io/your-shop/api:latest
$ dzc run -d -p 3000:3000 ghcr.io/your-shop/api:latest
```

The engine never keeps your password. `docker` keeps it, in the place it always does, and sends it with each request.

The engine keeps one platform of an image, the one you pulled. On an Apple silicon Mac, images made only for Intel run too. Say so with `docker run --platform linux/amd64 …`. They run through Apple's translation, so expect them to be slower than an image made for your Mac.

## Build your own

Building is the `docker` command's job:

```sh
$ docker build -t market-api ./api
$ dzc run -d -p 3300:3000 --name api market-api
```

`docker build` uses BuildKit, Docker's own builder. The engine runs it for you, as a container it looks after itself. It's fetched the first time you build, so that build takes longer. It stops a minute after the last build, and it isn't in your list of containers. It keeps up to 10 GB of build cache.

What works, checked with the real tools:

- `docker build`, `docker buildx build` and `docker compose build`
- Dockerfile secrets, cache mounts and several stages, which come with BuildKit
- `RUN` steps for `linux/amd64` on an Apple silicon Mac
- `RUN` steps that reach a server on your Mac, at `host.docker.internal`

If your `docker` has no buildx, the engine builds with the older, simpler builder. That one ignores `--cache-from`, `--add-host`, `--squash`, `--output` and limits on memory and processors.

### Use it in a project

A `container` block in `doze.hcl` runs an image; it doesn't build one. Build it with `docker build`, then name it:

```hcl
container "api" {
  image = "market-api"
  port  = 3000
}
```

For your own code there's usually no need. An `app` block runs it straight from its folder, with your own command: [Run your code](/docs/guides/run-your-code/).

## In a script

- `-o json` prints one JSON document, and one a line for things that go on, like `dzc logs -f`. Errors come as JSON too, on standard error.
- `-o plain` is the table without colour. You get it by itself when the output goes to a file or another program.
- `-q` prints nothing. Only the exit code answers.
- `-y` answers yes to questions. It never answers one that asks you to type a word, which guards deleting data.

| Exit code | Means |
|---|---|
| 0 | It worked |
| 1 | It failed |
| 2 | The command isn't right |
| 4 | No such container or image |
| 7 | The container belongs to a doze project that isn't up |
| 9 | It needs a yes, and nobody is there to give it |
| 10 | The engine or the computer: not running, not allowed, no network |
| 11 | Only part of it worked |
| 130 | You stopped it with Ctrl-C |

`run` and `exec` end with the code of the program they ran. `DOZE_YES=1` is the same as `-y`, and `DOZE_NO_INPUT=1` or `CI=1` makes sure it never asks.

## If something goes wrong

- **It ends right away.** Read `dzc logs web`. If it fails three times within a minute, the list says it keeps ending.
- **The page doesn't answer.** The program may listen only on its own `127.0.0.1`. [Networking](/docs/containers/networking/#it-doesnt-answer) explains.
- **The pull fails.** The message says whether the image wants a login, the login is wrong, or the registry asks you to wait.

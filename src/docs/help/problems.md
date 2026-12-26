---
title: When something's wrong
lead: Find what you see, run one command to learn the cause, and fix it. Three commands answer most questions.
---

Start with these, in your project's folder:

| Command | Tells you |
|---|---|
| `doze status` | What state everything is in, with a note beside what's wrong |
| `doze logs api` | What `api` printed, also after it crashed or while it sleeps |
| `doze doctor` | What's wrong with this computer: names, https, ports, the container engine |

And `doze why api` explains why something is awake or asleep. If you have a message with a number like `DZ0301`, look it up in [Errors](/docs/reference/errors/).

## Starting

### It won't start

```sh
doze logs api
```

The last lines are nearly always the program's own reason: a missing package, a missing variable, a file that isn't there. Fix that, then:

```sh
doze restart api
```

doze tries a program that crashes a few times, with longer and longer waits. After that it says `doze stopped trying` and waits for `doze restart`.

If the log is empty, the command itself may not run. doze runs it in the project's folder, or in `dir`, with the variables of the terminal you ran `doze up` in. Try the same line there yourself. If you've just installed the tool, open a new terminal and run `doze down` and `doze up`.

### It says it didn't become ready in time

```text
did not become ready within 1m0s
not ready within 60 s: port 5432 does not listen
```

The program runs, but doze can't tell that it works. Look at its log first.

| Cause | Fix |
|---|---|
| It's just slow, for example on its first build | A longer `ready_timeout = "5m"` in the block. It's left running, so it may still get there |
| It listens on another port | See the next problem |
| The path in `http("/healthz")` answers with an error | Open that address yourself, and correct the path or the program |
| The text in `log("…")` never appears | Copy the text from `doze logs` |

### It listens on the wrong port

```text
web listens on :5173, not on $PORT that doze gave it; start it with
--port $PORT (vite: --port $PORT --strictPort), or set direct = true
to have doze leave its port alone
```

doze holds the port people use, so it can wake your program, and gives the program another one in `$PORT`. Your program has to listen there:

```hcl
app "web" {
  run  = "npx vite --port $PORT --strictPort"
  port = 5173
}
```

If the program can't be told its port, `direct = true` lets it have `port` itself. It then never sleeps. [Run your code](/docs/guides/run-your-code/) has the line for many frameworks.

### The port is taken

```text
127.0.0.1:8025 is held by post's mail
```

The message says who has it: a block of another project, here `mail` of the project `post`, or a program with its process number. `doze doctor` also lists ports that two of your projects both want.

- **Another program**: stop it, or in the app use the button beside the message.
- **Something you want to keep**: change `port`, or for a container `host_port`.
- **Only a note that it's "reachable by name only"**: nothing is broken. The block works at its name, and just not at `localhost`.

With [names](/docs/idea/names/) set up, two projects can use the same port. Without them they can't.

### doze.hcl has a mistake

```sh
doze lint
```

It shows the line, points at the place, and often names what you meant. If it says there's no value for a variable, give it one with `--var`, `DOZE_VAR_` and its name, or a [`default`](/docs/reference/doze-hcl/#variable).

### I changed doze.hcl and nothing happened

Run `doze up` again. The file is read when the project comes up, not while it runs. For new topics or buckets inside a module, `doze sync` is enough.

### A task didn't run

A task runs when something that waits for it starts, and only if there's a reason to. `doze task` lists them, with how each last ran. To run one now: `doze task migrate`. If nothing has it in `after`, it only runs by hand. [When it runs again](/docs/guides/migrations-and-seeds/#when-it-runs-again) has all the reasons.

### After a restart of my computer everything is gone

It's only down. Projects don't come back by themselves: run `doze up`. Your data is where it was.

## Sleeping and waking

### It won't sleep

```sh
doze why db
```

| It says | So |
|---|---|
| `2 connections` | A program or a database tool is still connected. An open connection keeps it awake, even if nothing goes over it. Close the tool, or make your app's connection pool close idle connections |
| `api needs it` | `api` is awake, and it reads from this one. It sleeps after `api` does |
| `pinned awake` | Somebody pinned it: `doze pin --off db` |
| nothing about a time | It may have no port, `direct = true` or `sleep = "never"`. Those stay up |

An app that asks its database something every few seconds keeps both awake. [Sleeping and waking](/docs/idea/sleep/) goes through all of this.

### It sleeps while I still need it

Pin it for now with `doze pin api`. For good, give the block a longer `sleep = "30m"`, or `sleep = "never"`. A worker that has to be there when no one connects is a program [with no port](/docs/guides/run-your-code/#workers-with-no-port): it stays up.

### After doze sleep, some of it stays asleep

A connection wakes a program, and what that program needs. A worker that waits for messages gets no connections, so it sleeps on, and its work isn't done. `doze wake` brings everything back.

### It won't wake

`doze status` shows why.

| State | Fix |
|---|---|
| `off` | Someone turned it off: `doze on db` |
| `paused` | `enabled = false` in `doze.hcl`. Take it out and `doze up` |
| `failed` | It kept crashing. Read `doze logs db`, then `doze restart db` |
| not in the list, or `stopped` | The project isn't up: `doze up` |

### My cache is empty after a while

A cache that only keeps its data in memory loses it when it stops, and sleep stops it. Valkey and Redis save it if their block has a `volume`, as in [the recipe](/recipes/valkey/). For one that can't, such as Memcached, write `sleep = "never"`.

### My container is slow the first time

The first start downloads the image, which can take minutes for a large one, and a database also sets itself up. That's once. `doze logs db` has something to show when the download is done and the container runs.

Later, on a Mac, the first container after a long quiet time also waits for the small virtual machine to wake. If you notice it often, keep it ready for longer:

```sh
doze containers settings warm 2h
```

### My program gives up before the database has woken

Some programs wait a second or less for a connection. Raise the connection timeout in your program. Or wake it beforehand: put the database's address in the app's `env` as `container.db.url`, and doze has it ready before the app starts.

## Names and https

### The name doesn't open

Is the project up? Names lead nowhere when it's down. If it is:

```sh
doze doctor
```

If a line under names has a ✗, this sets it right, with one password:

```sh
doze doctor --fix
```

If everything is fine there:

- **You looked it up before it existed.** macOS remembers for a minute or so that there was no such name. Wait, then try again.
- **A VPN or a security program** answers all lookups itself. Look for a setting that leaves `.doze` alone.
- **Your browser searches for it instead.** Type `http://` in front the first time.
- **You're in a container.** A container finds other blocks through what `doze.hcl` gives it, such as `container.db.url`.
- **The names were never set up here.** `doze status` says so under its list, and shows the addresses to use instead, on `127.0.0.1`.

### The name opens the wrong thing, or an error page of doze's

doze's page says which: the project has no such name, or the program behind it doesn't answer. For the second, see its log. If a name belongs to another project, two folders have the same `stack`: give one another name.

### Port 80 or 443 is taken

Another web server on your computer has it. Names still work with a port, `http://api.shop.doze:3000`. For the ones without, stop the other server. `doze doctor` names it under "front door".

### The browser doesn't trust the certificate

`doze doctor --fix` adds doze's certificate authority to your system. Restart the browser afterwards. Programs that don't look at the system's list are covered in [https and your own domains](/docs/guides/https-and-domains/#when-it-doesnt-open).

### localhost doesn't reach my container

A container answers at its name. To have it on `127.0.0.1` as well, give it a `host_port`:

```hcl
container "db" {
  image     = "postgres:18"
  port      = 5432
  host_port = 5432
}
```

## Containers

### The container engine doesn't answer

```sh
doze containers doctor
```

It checks the parts one after another and says what to do. On a Mac, containers need macOS 26. If the engine isn't there yet, `doze containers install` adds it. On Linux you must be in the group `doze-containers`, and have logged in again since.

### Postgres says the password is wrong, though I changed it

The Postgres image reads the user and password only when its data is empty. Change it inside the database, or, if you can lose the data, start fresh with `doze reset db`. [More about this](/docs/guides/databases/#the-user-and-password-are-read-once).

### My data is gone

Look before you change anything. Data is kept by the volume's name, which is made of the project, the block and the volume. If one of those was renamed, the old data is still there under the old name, such as `shop-db-data`. In the app, Containers has a list of all volumes. In a terminal, use the `docker` command, [pointed at doze's engine](/docs/containers/install-alone/#the-docker-command):

```sh
docker volume ls
```

Put the old name back in `doze.hcl` and `doze up`. The same goes for apps and modules in a project folder that was moved or renamed; see [Moving a project's folder](/docs/idea/data/#moving-a-projects-folder). If the block has no `volume` at all, its data went with the container.

### A shared container refuses my settings

Another project uses it with different ones, and the message lists the differences. Make them the same, use your own container by leaving `shared` out, or change it for everyone with `doze up --change-shared`.

### An image won't download

`doze containers pull postgres:18` shows the registry's own words. A name that doesn't exist and one you may not see look the same. For a private image, sign in and pull it with the `docker` command, [pointed at doze's engine](/docs/containers/install-alone/#the-docker-command). For a proxy or a mirror, see [the engine's settings](/docs/containers/settings/#behind-a-company-network).

### The disk is full

```sh
doze containers disk
doze containers clean
```

The first shows what takes the room, the second removes images nothing uses. Volumes are only removed if you ask for it.

## doze itself

### doze: command not found

On a Mac, open the app: the checklist on Home, or Settings, Machine, adds the command. Then open a new terminal.

### It says a newer or older doze runs the project

You updated doze while the project was up. Its services stop for a moment when you do this:

```sh
doze down
doze up
```

### A module can't be downloaded

Check your network and proxy, then `doze modules verify`. If a module's release is on this computer already, it runs without a network. If `doze.lock` came out of a git merge broken, take one side of it, then `doze lint`.

### Something hangs, or nothing here fits

```sh
doze down
doze up
```

No data is lost by that. If it happens again, please [report it](/docs/help/report-a-problem/).

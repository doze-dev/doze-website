---
title: Commands
lead: Every command, every flag and every exit code. Everything the app does is also a command, for a terminal, a script or a CI run.
---

`doze` on its own opens the app. Over SSH, or when its output goes to another program, it prints the project's status instead. `doze help up` or `doze up --help` shows one command's own help, and `doze version` or `doze --version` says which doze this is.

Commands act on the project of the folder you're in: the nearest `doze.hcl`, here or in a folder above.

## All of them

| To | Use |
|---|---|
| Start and stop the project | [`up`](#doze-up) · [`down`](#doze-down) · [`sync`](#doze-sync) |
| See what's going on | [`status`](#doze-status) · [`logs`](#doze-logs) · [`why`](#doze-why) |
| Act on one part | [`wake`](#doze-wake) · [`sleep`](#doze-sleep) · [`restart`](#doze-restart) · [`pin`](#doze-pin) · [`off` and `on`](#doze-off-and-doze-on) · [`reset`](#doze-reset) · [`task`](#doze-task) |
| Keep a copy of the data | [`backup`](#doze-backup) · [`restore`](#doze-restore) |
| Use what's running | [`url`](#doze-url) · [`connect`](#doze-connect) · [`env`](#doze-env) · [`run`](#doze-run) · [`output`](#doze-output) · [`open`](#doze-open) |
| Write and check the file | [`init`](#doze-init) · [`add`](#doze-add) · [`lint`](#doze-lint) · [`fmt`](#doze-fmt) |
| Set up this computer | [`doctor`](#doze-doctor) · [`dns-setup`](#doze-dns-setup) · [`trust`](#doze-trust) |
| Look after modules | [`modules`](#doze-modules) · [`modules upgrade`](#doze-modules-upgrade) · [`modules docs`](#doze-modules-docs) · [`modules verify`](#doze-modules-verify) |
| Work with containers | [`containers`](#doze-containers), with commands of its own |
| Look after doze | [`version`](#doze-version) · [`update`](#doze-update) · [`bug`](#doze-bug) · [`completion`](#doze-completion) · `help` |

A few have a second name: `status` is also `tree`, `ls` and `ps`; `wake` is `boot`; `sleep` is `reap`; `pin` is `keepawake`; `url` is `copy`; `modules` is `mod`; `containers` is `cs`.

## Flags for every command

| Flag | Default | What it does |
|---|---|---|
| `-c`, `--config <path>` | the nearest `doze.hcl` | Which project. A folder means all its `.hcl` files together |
| `--var <name=value>` | | Sets a [`variable`](/docs/reference/doze-hcl/#variable). Repeat it for more |
| `--json` | off | Prints one JSON document instead of text. See [JSON](#json) |
| `-q`, `--quiet` | off | Prints nothing on standard output. The exit code is the answer |
| `-y`, `--yes` | off | Answers yes to questions. Two it leaves: taking over a container that another project's folder made, and replacing the data of a container that projects share |
| `--timeout <duration>` | `5m` | How long to wait for one service to be ready. Units from `ns` to `h`, as in `90s` |
| `--no-color` | off | No colours |
| `-h`, `--help` | | Help |
| `-V`, `--version` | | The same as `doze version` |

Many commands also have `--dry-run`: it shows what would happen and changes nothing.

## The project

### doze up

```sh
doze up [service]...
```

Brings the project up in the background and hands the terminal back. At a terminal, a plain `doze up` offers what you started last time; without one it starts everything.

| Flag | What it does |
|---|---|
| `-f`, `--follow` | Then shows the logs as they come. Ctrl-C stops the logs, not the project |
| `--last` | Starts what was started last time, without asking |
| `--all` | Starts everything, without asking |
| `--change-shared` | Changes a shared container's settings to those of this `doze.hcl`, for the other projects that use it too |
| `--dry-run` | Shows each step and does none |

```sh
$ doze up
→ postgres waking…
✓ postgres awake in 132ms
→ migrate-orders waking…
✓ migrate-orders done
→ orders waking…
✓ orders awake in 26ms
```

Run it again after you change `doze.hcl`: doze restarts its own background program, and what was awake wakes again. It may ask first, when a change would leave data behind or when a shared container's settings differ from another project's. Exit code 8 means something wasn't ready in time, and 11 that some of it didn't start.

### doze down

Stops everything in the project and doze's background program for it, then checks that nothing is left. Data stays. `--dry-run` shows what it would stop.

```sh
$ doze down
✓ doze stopped
```

[Shared](/docs/idea/sharing/) containers stay up, because other projects may be using them. It works even when `doze.hcl` has a mistake in it.

### doze sync

```sh
doze sync [service]
```

Applies what changed *inside* a module's block, such as a new topic or bucket, to the running module. It shows the changes and asks before making them; `--dry-run` only shows them. Away from a terminal it needs `-y`. For any other change to the file, use `doze up`.

### doze status

Each part of the project: its state, its address, connections, memory, processor use and a note. It also works when the project is down.

| Flag | What it does |
|---|---|
| `-w`, `--watch` | Stays on screen and redraws as things change |
| `--graph` | Draws what needs what, as a tree. Not together with `-w` |

The states are explained in [Words we use](/docs/reference/glossary/#states).

### doze env

```sh
doze env [service]...
```

Prints the variables that clients need to reach the project's services, as `export` lines for your shell. When two services use the same variable, the block's name is added to the end. `--dotenv` prints `NAME=value` lines for a file. It starts doze's background program if the project is down, and wakes nothing.

```sh
eval "$(doze env)"
doze env --dotenv > .env.local
```

### doze output

```sh
doze output [name]
```

The [`output`](/docs/reference/doze-hcl/#output) values of the file. With a name it prints only the value, a sensitive one too. The list hides sensitive ones unless you add `--raw`. It starts doze's background program if the project is down.

### doze run

```sh
doze run --env -- npm test
```

Runs a command with doze's background program up, so whatever the command connects to wakes. `--env` gives the command the variables of `doze env`. The exit code is the command's own.

## One service

Give one or more names. Except for `logs`, `url`, `connect` and `why`, each has `--dry-run`. For a shared container most of these are refused in one project, with the [`doze containers`](#doze-containers) command to use for all of them.

### doze wake

Wakes services now, with what they need. With no name, everything but the tasks that are run by hand.

### doze sleep

Puts services to sleep now and keeps their data. With no name, everything that's awake. The next connection wakes them.

### doze restart

Stops services and starts them again. It's also how you tell doze to try again after it gave up on one. It needs a name.

### doze off and doze on

`off` stops services and keeps them stopped: no connection wakes them. `on` puts them back, and each wakes on its next connection. It's for the current run; to leave a block out for good, write `enabled = false`.

### doze pin

Keeps services awake however long they're unused, until you unpin them or doze stops.

| Flag | What it does |
|---|---|
| `--off` | Unpins: they may sleep again |
| `--toggle` | Pins what isn't pinned, and the other way round |

### doze reset

Deletes the data of the services you name. Each starts fresh the next time it wakes, and the tasks that filled it run again. It lists what goes and what stays, and asks. Away from a terminal it needs `-y`.

> There's no undo, so [`doze backup`](#doze-backup) first if you may want it again. A container's own volumes are deleted. Folders of your computer that it mounts are not.

### doze backup

```sh
doze backup [name]...
```

Copies the data of the services you name into one file, or of every service that has some. They sleep while it's copied, with what uses them, and wake again afterwards. The files are in `~/.doze/backups`, and stay until you delete them. [Your data](/docs/idea/data/#keep-a-copy) says what's in one.

| Flag | What it does |
|---|---|
| `--to <path>` | Writes it somewhere else: into a folder, or to a name that ends in `.tar`. It never writes over a file |
| `--list` | Lists this project's backups |
| `--dry-run` | Shows what would be copied and what would sleep |

### doze restore

```sh
doze restore [name]...
```

Puts a backup's data back: the newest one, for all that's in it or only for the services you name. It asks first, and away from a terminal it needs `-y`. What was there is kept, so that `--undo` can bring it back.

| Flag | What it does |
|---|---|
| `--from <file>` | Which backup to take |
| `--undo` | Brings back what the last restore replaced |
| `--shared` | With `-y`: also replaces data that other projects share |
| `--any-version` | Goes ahead when the backup was made with another major version. The program may not be able to read it |
| `--dry-run` | Shows what would be replaced |

### doze task

```sh
doze task [name]
```

Runs a task now and shows its output. With no name it lists the tasks and how each last ran.

### doze logs

```sh
doze logs [name]...
```

What services printed. It works while they're asleep, after a crash and when the project is down. With no name, all of them together in order of time.

| Flag | Default | What it does |
|---|---|---|
| `-f`, `--follow` | off | Keeps printing as lines come. Not together with `--run` |
| `-n`, `--tail <n>` | `200` | How many lines, from the end |
| `--since <duration>` | | Only lines newer than this, such as `10m` |
| `--run <n>` | `0` | Which run: `0` is the newest, `-1` the one before, and any other number a run by its number |

### doze url

Prints how to reach a service, ready to paste or to send to your clipboard. For a container's [further port](/docs/reference/doze-hcl/#more-ports), add its name: `doze url rabbitmq.web`.

### doze connect

Opens a client for a service, signed in: `psql` for Postgres, `valkey-cli` for Valkey, and so on, picked by the start of its `url`. If the client isn't on your computer, doze looks for it inside the container. Connecting wakes the service. The exit code is the client's.

### doze why

Why a service is awake or asleep: what woke it, what keeps it awake, when it will sleep and how it last stopped. With the project down it tells you what happened last.

## Write and check the file

### doze init

Writes a `doze.hcl` from what it finds in the project, such as a Compose file, package files and the variables your code reads. Each block has a comment that says why it's there. [A project you have](/docs/start/your-own-project/) shows it at work.

| Flag | What it does |
|---|---|
| `--wizard` | Asks you what to run instead of reading the project |
| `--force` | Writes over the `doze.hcl` that's there |
| `--dry-run` | Shows the file and writes nothing |

### doze add

```sh
doze add <what> [name]
```

Adds one block to `doze.hcl` and shows how an app uses it. `what` is an image doze knows, a module or any image.

| Flag | What it does |
|---|---|
| `--version <v>` | The image's tag, or the version a module behaves as |
| `--port <n>` | The port. When the usual one is taken in the file, doze picks the next free one |
| `--as <how>` | `container` (the usual), `installed` for a program on your computer, or `download` |
| `--dry-run` | Shows the block and writes nothing |

These names come with a login, a volume, a check and a `url` where that makes sense:

| Name | Image | Port |
|---|---|---|
| `postgres` | `postgres:18` | 5432 |
| `mysql` | `mysql:8.4` | 3306 |
| `mariadb` | `mariadb:11.8` | 3306 |
| `mongo` | `mongo:8.0` | 27017 |
| `clickhouse` | `clickhouse/clickhouse-server:26.8` | 8123 |
| `valkey` | `valkey/valkey:9` | 6379 |
| `redis` | `redis:8` | 6379 |
| `kvrocks` | `apache/kvrocks:2.17.0` | 6666 |
| `memcached` | `memcached:1.6` | 11211 |
| `rabbitmq` | `rabbitmq:4-management` | 5672, and its page on 15672 |
| `nats` | `nats:2` | 4222 |
| `temporal` | `temporalio/temporal:1.11.0` | 7233, and its page on 8233 |
| `opensearch` | `opensearchproject/opensearch:3` | 9200 |
| `meilisearch` | `getmeili/meilisearch:v1.60` | 7700 |
| `mailpit` | `axllent/mailpit:v1.35` | 1025, and its page on 8025 |
| `minio` | none is published; use `--as installed` | 9000 |

`--as installed` knows how to start `mongo`, `mailpit`, `meilisearch`, `memcached`, `minio` and `nats`. For any other image, say the port it listens on:

```sh
doze add nginx:1 --port 80
```

### doze lint

Checks `doze.hcl`. It starts nothing, writes nothing and needs no network.

```sh
$ doze lint
✓ doze.hcl is valid: 2 modules, 2 apps, 1 service, 1 task, 1 container
```

A mistake is exit code 5. A warning, such as a variable that nothing reads or a mounted folder that isn't there, still exits 0.

| Flag | What it does |
|---|---|
| `--modules` | Also starts the modules to check their blocks. It may download them and write `doze.lock`. Exit code 11 if one couldn't be checked |

### doze fmt

Tidies the layout of `doze.hcl` and the other `.doze.hcl` files beside it.

| Flag | What it does |
|---|---|
| `--check` | Changes nothing, lists the files that would change, and exits 1 if there are any |
| `--dry-run` | Shows the changes |

## This computer

### doze doctor

Looks for anything that would stop doze here, and gives the fix for each thing it finds. On a Mac it also makes the repairs that need no password. Exit code 1 means something needs you.

| Flag | What it does |
|---|---|
| `--fix` | Sets up what's missing, with one password |
| `--look` | Only looks. No repairs at all |
| `--dry-run` | With `--fix`: shows the script it would run |
| `-v`, `--verbose` | Adds the history of doze's certificates |

### doze dns-setup

The one-time set-up that makes `.doze` names open: the same as `doze doctor --fix`. What it puts on your computer is in [Files and ports](/docs/reference/files-and-ports/#what-the-set-up-adds).

| Flag | What it does |
|---|---|
| `--check` | Says what's set up. No password |
| `--uninstall` | Takes all of it out again, with doze's certificates |
| `--dry-run` | Shows the script and doesn't run it |

### doze trust

Makes the project's own [`domains`](/docs/guides/https-and-domains/) lead to this computer, with https your browser trusts. One password.

| Flag | What it does |
|---|---|
| `--check` | Says which domains are set up. No password |
| `--remove` | Takes this project's domains out. doze's certificate stays trusted, as the `.doze` names use it; `doze dns-setup --uninstall` removes that |
| `--rotate` | Makes a new certificate authority and trusts it |
| `--forget <sha256>` | Removes an old doze certificate whose key is gone. The first 8 characters are enough |
| `--dry-run` | Shows the script and doesn't run it |

## The app and modules

### doze open

```sh
doze open [folder or link]
```

Opens the app at this project, at another folder, or at a link such as `doze://shop/db`.

| Flag | What it does |
|---|---|
| `--show <service>` | Opens it at this service |
| `--console <name>` | Opens the service's own web page in your browser instead of the app. With `--json` too, which adds the address. Over SSH it only prints it |

### doze modules

The modules the project uses: the release `doze.lock` holds, and the newest that fits. It answers from what this computer already knows and refreshes that in the background.

### doze modules upgrade

```sh
doze modules upgrade [module]...
```

Moves `doze.lock` to the newest releases that fit. With no name, all of them. What's running changes at the next `doze up`.

| Flag | What it does |
|---|---|
| `--check` | Changes nothing. Exits 1 if there's something to upgrade |
| `--dry-run` | Shows each from and to, and exits 0 |

### doze modules docs

```sh
doze modules docs kafka
```

What a module does, an example and every argument. `--web` opens its page in the browser.

### doze modules verify

Checks each release in `doze.lock` against the signed registry again. Exit code 0 is good, 1 a mismatch, 10 nothing could be checked, 11 only some of it.

## doze itself

### doze version

The version, and the kind of computer it was built for. `--json` adds the versions of the protocols it speaks.

### doze update

Updates doze the way it was installed. From Homebrew it runs `brew upgrade doze`. Otherwise it says where the new one is. Projects that are up move to the new doze, and their services stop for that moment. Exit code 11 means one of them still runs on the old doze. `--dry-run` shows the plan.

### doze bug

Writes a report to a file and says where it is. It sends nothing. See [Report a problem](/docs/help/report-a-problem/).

### doze completion

Prints the script that lets your shell complete commands, flags and the names in your `doze.hcl`.

| Shell | Put this in | |
|---|---|---|
| bash | `~/.bashrc` | `source <(doze completion bash)` |
| zsh | `~/.zshrc` | `source <(doze completion zsh)` |
| fish | `~/.config/fish/config.fish` | `doze completion fish \| source` |
| PowerShell | your profile | `doze completion powershell \| Out-String \| Invoke-Expression` |

## doze containers

Containers and the engine that runs them, whether they belong to a project or you started them yourself. `dzc`, the command that comes with [the engine on its own](/docs/containers/install-alone/), has the same commands and flags, except `off`, `on` and `reset`, which are for containers that projects share. The [Containers](/docs/containers/overview/) pages show how to use them.

With nothing after it, `doze containers` lists what's running, and `-a` adds the stopped ones. These have their own way to give JSON: `-o json` (`--output json`), not `--json`. `-o plain` is the list without colours. `-c`, `--var` and `--timeout` do nothing here.

A container is named by its name or the start of its id.

### Containers

| Command | What it does | Flags |
|---|---|---|
| `run <image> [command]` | Makes a container and starts it | [below](#flags-of-run) |
| `ps` | The list | `-a`, `--all`: stopped ones too |
| `logs [name]` | Its output. Never wakes it | `-f`, `--follow` · `-n`, `--tail <n>` · `-t`, `--timestamps` |
| `exec <name> <command>` | Runs a command in it, and wakes it if it sleeps | `-i`, `--interactive` · `-t`, `--tty` · `-e`, `--env` · `-w`, `--workdir` · `-u`, `--user` |
| `start <name>…` | Starts or wakes | |
| `stop <name>…` | Stops. A connection won't wake it | `-t`, `--time <seconds>`: how long to wait before it's killed |
| `restart <name>…` | Stops and starts | `-t`, `--time <seconds>` |
| `sleep [name]…` | Sleeps now; the next connection wakes it. With no name, the engine's small virtual machine sleeps | `--force`: with no name, don't ask about containers that are awake |
| `rm <name>…` | Removes | `-f`, `--force`: stop it first · `-v`, `--volumes`: its unnamed volumes too, or every volume of a shared one |
| `inspect <name>…` | Everything about it, as JSON | |
| `open <name>` | Opens it in the browser. If it isn't a web page, says how to connect | `--url`: print the address |
| `names` | Every `.doze` name that containers answer at | |
| `top` | A live view of all of it, [with keys](/docs/containers/the-terminal-view/) | |
| `off <name>…`, `on <name>…` | For shared ones: nothing wakes it until `on`. Asks first | |
| `reset <name>…` | For shared ones: deletes everything in it. Asks first | |
| `pull <image>` | Fetches an image | |
| `images` | The images that are here | |

#### Flags of run

| Flag | What it does |
|---|---|
| `-d`, `--detach` | Starts it in the background |
| `-i`, `--interactive` | Keeps its input open |
| `-t`, `--tty` | Gives it a terminal |
| `--rm` | Removes it when it ends |
| `--name <name>` | Its name |
| `-p`, `--publish <port>` | `8080:80`, or `127.0.0.1:8080:80`, with `/udp` at the end for UDP |
| `-e`, `--env <var>` | `NAME=value`, or `NAME` to pass on your shell's |
| `-v`, `--volume <mount>` | `data:/path`, `/folder/here:/path`, or `/path`. End with `:ro` for read-only |
| `-l`, `--label <label>` | `key=value`. [The ones doze reads](/docs/containers/labels/) |
| `-w`, `--workdir <dir>` | The folder it runs in |
| `-u`, `--user <user>` | The user it runs as |
| `--entrypoint <program>` | Runs this instead of the image's own |

### The engine

| Command | What it does | Flags |
|---|---|---|
| `status`, `engine status` | The engine's state, its last wake, disk and Docker socket. Never wakes it | `-w`, `--watch` |
| `wake`, `engine start` | Wakes the virtual machine now | |
| `engine stop` | Stops it and the engine. Asks while containers are awake | `--force`: don't ask |
| `engine logs` | The engine's own log | `-f`, `--follow` · `-n`, `--tail <n>`, 200 if you don't say |
| `engine warm [time]` | The same as `settings warm` | |
| `settings` | Every setting | |
| `settings memory`, `cpus`, `warm`, `proxy`, `mirrors`, `insecure`, `addresses` | Changes one. See [Settings](/docs/reference/settings/#the-container-engine) | for `proxy`: `--https <url>` · `--bypass <list>` · `--containers yes\|no` |
| `doctor` | Checks the engine, then really pulls an image, looks up a name and opens a port | `--quick`: start nothing · `--docker`: what works with the `docker` command |
| `disk` | What's on the disk, and what cleaning would give back | |
| `clean` | Removes images no container uses | `--volumes`: unused volumes too, after you type the word · `--force`: with `-y --volumes`, without typing it · `--dry-run` |

On Linux there's no virtual machine: the engine runs containers directly.

### Using the docker command with it

| Command | What it does | Flags |
|---|---|---|
| `shell-init` | A line for your shell's start-up file, so `docker` talks to this engine | `--shell sh\|bash\|zsh\|fish` |
| `env` | The same as a line for a `.env` file | `--host`: only the address |
| `context` | Adds a Docker context named `doze`. It doesn't switch to it | `--remove` · `--dry-run` |
| `default` | Makes this engine the one every tool finds first. One password | `--undo` · `--dry-run` |

### Installing it

| Command | What it does | Flags |
|---|---|---|
| `install` | Sets the engine up, or updates it. On a Mac the engine needs no password; on Linux one | `--from <file>`: a release you already have · `--previous`: on a Mac, back to the one before · `--dry-run` |
| `uninstall` | Removes the engine and keeps your images and volumes | `--delete-data`: those too, after you type the word · `--force`: don't ask · `--dry-run` |

## Exit codes

For scripts. They don't change between releases.

| Code | In JSON | Meaning |
|---|---|---|
| 0 | | It worked |
| 1 | `failed` | It didn't, for a reason with no code of its own. Also when `fmt --check` or `modules upgrade --check` found something |
| 2 | `usage` | The command line is wrong |
| 4 | `not_found` | Nothing has that name |
| 5 | `config_invalid` | `doze.hcl` or `doze.lock` has a mistake |
| 6 | `no_config` | There's no `doze.hcl` here or above |
| 7 | `daemon_down` | The project isn't up, and this command needs it |
| 8 | `timeout` | It took longer than allowed |
| 9 | `needs_confirmation` | There's a question and nobody to ask: add `-y` |
| 10 | `machine` | Something about this computer: the network, a port, a permission |
| 11 | `partial` | Done, but not all of it |
| 130 | `interrupted` | Ctrl-C |

`doze run`, `doze connect`, `doze containers run` and `doze containers exec` give the exit code of the program they ran. Every message also has an id, such as `DZ0302`: see [Errors](/docs/reference/errors/).

## JSON

With `--json` a command prints one document, always in the same envelope:

```sh
$ doze lint --json
{
  "schema": "doze/v1",
  "command": "doze lint",
  "ok": true,
  "data": {
    "config": "doze.hcl",
    "declared": {
      "app": 2,
      "container": 1,
      "module": 2,
      "service": 1,
      "task": 1
    },
    "disabled": 0,
    "unchecked": []
  }
}
```

| Field | What it holds |
|---|---|
| `schema` | `doze/v1`. The `doze containers` commands, with `-o json`, say `doze/v2` |
| `command` | The command that ran |
| `ok` | Whether it worked |
| `data` | The answer. With `--dry-run`, the plan |
| `warnings` | If there are any |
| `error` | When `ok` is false: `code` and `exit` from the table above, `id`, `message`, and often `fix` |

Commands that keep going, `doze logs -f` and `doze status -w`, print one JSON document on each line. These have no JSON and refuse the flag: plain `doze`, `run`, `connect`, `completion`, and `open` without `--console`.

```sh
doze status --json | jq -r '.data.services[].name'
```

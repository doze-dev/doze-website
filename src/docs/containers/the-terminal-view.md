---
title: The terminal view
lead: One screen for all your containers. What's awake, what each one holds, its logs, its files, and a key for everything you'd do to it.
---

```sh
$ dzc top
```

With doze it's `doze containers top`.

```text
 dzc   ● awake 15m · VM 473 MB
 6 awake · 3 asleep     memory 148 MB     disk 2.8 GB

 ╭─ Containers ───────────────────╮ ╭─ market-api-1 ─── ● awake ─╮
 │ market · compose               │ │ compose project market     │
 │▌● market-api-1    awake  32 MB │ │                            │
 │   market-api · localhost:3300  │ │ Awake for 2m.              │
 │ ● market-db-1     awake  61 MB │ │ Sleeps in 1:55.            │
 │   postgres · localhost:5532    │ │                            │
 │ on their own                   │ │ Memory  32 MB              │
 │ · adminer       asleep [23 MB] │ │ address localhost:3300     │
 │   adminer · localhost:8089     │ │ listening on 3000          │
 ╰────────────────────────────────╯ ╰────────────────────────────╯
 ⏎ connect  l logs  s shell  d details  z sleep  x stop  ? keys
```

The list is on the left. The container you're on is on the right, with what it uses, how to reach it, and when it will sleep. The line at the bottom always shows the keys that make sense right now.

Looking wakes nothing. A sleeping container stays asleep while you read its log or its details, and so does the engine.

## The dots

| | Means |
|---|---|
| `●` awake | It's running |
| `◐` dozing | Idle, and frozen where it stands. It still holds its memory. |
| `·` asleep | It has ended, and its memory is given back. The number in brackets is how much. |

[Sleep and wake](/docs/containers/sleep/) explains what moves a container from one to the next.

## The keys you'll use most

| Key | Does |
|---|---|
| `↑` `↓` or `j` `k` | Move |
| `⏎` | Asleep: wake it. Stopped: start it. Awake: open it, or show how to connect. On a project's name: open the project. |
| `l` | Its log |
| `s` | A shell inside it |
| `d` | Its details |
| `z` | Put it to sleep |
| `x` | Stop it |
| `R` | Restart it |
| `⌫` | Remove it, after a question |
| `/` | Filter the list |
| `^k` (Ctrl-K) | Find any container, image, volume, screen or action by name |
| `?` | All the keys |
| `esc`, `q` | Back; `q` leaves from the first screen |

If you remember one, remember Ctrl-K. Type a few letters of what you want and press `⏎`.

## The screens

Press `:` and type a name to go to one.

**containers** is the first. The number keys `1` to `8` sort it by a column, and the same key again turns the order round: name, state, CPU, memory, address, how often it woke, what woke it last, and how long it's been in its state.

**images** and **volumes** list what's on the disk, with `⌫` to remove one. Removing a volume asks you to type its name, because there's no way back.

**disk** shows what takes the room and what a clean would give back:

```text
 ╭─ Disk ─────────────────────────────────────────────────╮
 │ images       ████████████░░░░░  2.2 GB   775 MB unused │
 │ volumes      █████░░░           648 MB   229 MB unused │
 │ containers                      0 B                    │
 │ build cache                     0 B                    │
 │ logs                            15 KB                  │
 │                                                        │
 │ Clean would remove 8 images, 775 MB. Volumes are kept. │
 ╰────────────────────────────────────────────────────────╯
 c clean these  v include volumes
```

**engine** shows the engine itself. `[` and `]` change how long its Linux machine stays up once nothing runs.

**settings** has the memory, processors, proxy and mirrors. `[` and `]` step a value, `⏎` lets you type one. [Memory, proxies and mirrors](/docs/containers/settings/) says what each means.

## One container

`d` opens its details: memory, processor, network and processes over the last while, then its addresses, its image, and when it sleeps. From there:

| Key | Shows |
|---|---|
| `e` | Its environment. Passwords and tokens are hidden until you press `v`. |
| `i` | Everything the engine knows, as JSON |
| `f` | Its files. `⏎` opens a folder or a file, `⌫` goes up, `s` saves a copy to your computer, `r` reads again. |
| `c` | Copies its address |
| `C` | Copies a command that connects to it |
| `[` `]` | The container before, and the one after |

## Logs

`l` opens the log and follows it as lines come.

| Key | Does |
|---|---|
| `f` | Stop following, or start again |
| `/` | Search; `n` and `N` go to the next match and the one before |
| `w` | Wrap long lines, or don't |
| `s` | Save it to a file |
| `g` `G` | The top, the bottom |

## A Compose project

Press `⏎` on a project's name. You get its services, its compose file, and all its logs together:

```text
 dzc › market · compose                          5 of 5 awake

 ╭─ Services ────────────────╮ ╭─ compose.yaml ─────────────╮
 │   SERVICE  STATE  ADDRESS │ │ name: market               │
 │ ● api      awake  :3300   │ │ services:                  │
 │ ● cache    awake  :6479   │ │   web:                     │
 │ ● db       awake  :5532   │ │     image: market-web      │
 │ ● mail     awake  :8125   │ │     build: ./web           │
 │ ● web      awake  :8088   │ │ … 32 below · f to scroll   │
 ╰───────────────────────────╯ ╰────────────────────────────╯
 ⏎ details  z sleep all  x stop all  f file  l logs
```

`a` starts all of them, `z` puts them to sleep, and `x` stops them after asking.

## The rest of the keys

| Key | Does |
|---|---|
| `X` | Remove every container on the screen that has ended, after one question |
| `Z` | Put the engine to sleep. It asks if containers are running. |
| `w` | Wake the engine |
| `L` | The engine's own log |
| `r` | Try a failed wake again, or connect again when the engine doesn't answer |
| `p` | During a pull: each layer of it |
| `g` `G` | First, last |

## Without a terminal

`dzc top` needs a real terminal. In a script, or through a pipe, use `dzc ps` for the list once, or `dzc status -w` for something that keeps printing. `-o json` works with both.

If you have doze, [the app](/docs/start/the-app/) shows the same containers in a window.

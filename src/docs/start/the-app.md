---
title: A tour of the app
lead: The Mac app shows what each project is running, why, and what it costs. Everything it does, the command does too, so use whichever you like.
---

The app is a window on the same projects the `doze` command runs. Start something in the terminal and the app shows it. Put something to sleep in the app and `doze status` says so.

It's for a Mac. On Linux you have the command, which does everything on this page that isn't a picture.

## Opening it

Open Doze.app, or type `doze` in a project's folder. Close the window and doze stays in the menu bar, as a small bat. Quit it altogether and your projects still keep running: they aren't part of the app.

A folder dropped on the window opens as a project. If it has no `doze.hcl` yet, the app says what it found there and offers three ways to begin: set it up from the project, copy a block from the [recipes](/recipes/), or start with an empty file. Nothing starts until you say so.

## Home

Home has a card for each project, with a small mark for every part of it. Above the cards are the totals: how many programs are running and the memory they take, how many are asleep, and how often something woke today.

If something is broken, it's at the top, with a button that fixes it. If nothing is, it says that.

`⌘0` brings you back to Home from anywhere. `⌘1` to `⌘9` are your open projects.

## A project

This is the example shop, with every part as a tile. A tile has the state, the memory, the address with a button to copy it, and a switch.

![A project as tiles: each app, container and module with its state, memory and address](/media/tiles.webp)

At the top right is the project's own switch. On is `doze up`, off is `doze down`. The moon beside it puts everything to sleep and leaves the addresses open.

The same project can be seen in five ways, on the keys `1` to `5`:

| Key | View | Good for |
|---|---|---|
| `1` | **Tiles** | Seeing it all at once |
| `2` | **List** | Many parts, and comparing memory |
| `3` | **Map** | Who calls whom |
| `4` | **Grid** | What needs what, as a table |
| `5` | **Setup** | Reading `doze.hcl` as it's written |

### The map

The map is drawn from `doze.hcl`. When one block uses another's address, there's a line between them.

![The map of the example shop, with everything awake](/media/map-awake.webp)

Leave the shop alone for a few minutes, and the parts nobody uses go dark:

![The same map with the web page, the gateway and the sign-in service asleep](/media/map-asleep.webp)

Pick a card to see its lines, with what it needs and what needs it:

![One card selected on the map, with its connections and a panel of what it needs](/media/map-lines.webp)

`/` finds a card, `⇧H` shows only its neighbours, and `⇧T` shows only what's in trouble.

## One part

Open a tile for its own page. The first tab answers the usual questions:

- **What's its address?** Ready to copy, also as the line for your `.env`.
- **How do I use it from my code?** A few lines for each common language.
- **Why is it awake?** The program that needs it, or the connections it has.
- **What happened lately?** When it woke, slept or crashed, and why.
- **What does it use?** Memory, CPU and connections over time.

If it failed, the page starts with what it said before it stopped. When another program has its port, the app names that program and offers to stop it.

The Logs tab has its output. A task's page has every run, with how long it took, and a button to run it again. Kafka and AWS have tabs of their own, for topics and messages, or buckets and queues. Looking at them doesn't wake anything.

On this page `w` wakes it, `s` puts it to sleep, `r` restarts it, `p` keeps it awake, and `y` copies the address.

## Logs

`⌘L` shows the logs of the whole project, merged in order of time.

![The merged logs of a project, with a list of its parts to show or hide](/media/logs.webp)

Type `/` to filter by a word, or by a pattern written `/like this/`. `1` to `4` choose how serious a line has to be. `[` and `]` step to the run before and after, so you can read what a program said before it was restarted. `c` copies the lines you've picked.

## Do anything with ⌘K

`⌘K` finds every project, part, container and command. Type a name to go there, or a name and what you want: `api restart`, `db logs`. Type a port number to see who has it.

![The search box, open over a project](/media/palette.webp)

Most rows also show the same thing as a command, which is a good way to learn it.

## Containers

The Containers tab beside Home has every container on doze's engine: your projects', those that several projects share, and any you started yourself with `docker` or `doze containers`.

![The Containers tab, with groups, states and addresses](/media/containers.webp)

A container's page has its files, a terminal, its logs and its settings. The other tabs have images, volumes with their sizes, and the engine: how much memory it may use, how long it stays warm, and proxies and mirrors.

## When something needs you

The bell collects two sorts of thing. Red is broken now: a program that keeps crashing, a task that failed, a port that's taken. Yellow is worth doing: `doze.hcl` has changed and the project hasn't been restarted, or a one-time set-up is missing. Each has its fix beside it.

Your Mac shows a notification only for the red ones, once each, and not for what you're already looking at. It disappears when the trouble is over.

## In the menu bar

The bat's menu has each project with its state, and lets you start it, put it to sleep or open its page without opening the window. A mark on the bat means something is broken.

To have it there when you log in, turn on **Open at login** in Settings. That opens doze in the menu bar only. It doesn't start your projects; after a restart of the Mac, the app offers to bring them up as they were.

## Settings

There are few, and none of them changes a project. How a project behaves is in its `doze.hcl`, so that everyone who has the project gets the same.

| Part | What's there |
|---|---|
| **General** | Light or dark, how tall rows are, open at login, reopen the last page |
| **Machine** | Each part of the set-up and whether it works, with one button to fix everything. Also what doze left behind and you may want gone |
| **About** | The version, and whether there's a newer one |

## Keys

`?` shows every key for the page you're on, and explains the words doze uses. All of them are listed in [The app](/docs/reference/app/).

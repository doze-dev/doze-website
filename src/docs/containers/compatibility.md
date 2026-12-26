---
title: Docker compatibility
lead: The engine answers Docker's own API, so Docker's tools work with it. This page says what was checked, what's refused, and what differs.
---

`docker` and the tools around it talk to an engine over an API that Docker publishes. doze-containers answers versions 1.44 to 1.54 of it. [The full list](/containers/compatibility/) goes through every operation, and it's made from the engine's own code.

In short: of the 107 operations, 63 are built. 30 get the answer Docker gives on a computer that isn't in a swarm. 14 are refused, by name, with a message that says why. Nothing is quietly ignored in between.

## What works

Each of these was checked with the real tool:

| Tool | |
|---|---|
| `docker run`, `start`, `stop`, `restart`, `kill`, `rm`, `rename` | works |
| `docker exec`, `attach`, `logs`, `top`, `stats`, `wait`, `cp` | works |
| `docker pull`, `images`, `tag`, `rmi`, `save`, `load`, `history` | works |
| `docker login`, `docker push`, private registries | works |
| `docker build`, with BuildKit and with the older builder | works |
| `docker buildx`, with its own builder container too | works |
| `docker compose up --wait`, `down -v`, `build`, `watch` | works, with Compose 5.4 |
| Volumes, and folders of your computer | works |
| Published ports, TCP and UDP, IPv4 and IPv6 | works |
| Testcontainers, with its clean-up helper | works, checked with the Go library |

`docker pause`, `commit`, `export`, `update`, `events` and `system df` are built too, but we haven't checked each one against Docker's behaviour in detail.

Images come from any registry that speaks the usual protocol. Pulls were checked from Docker Hub and from the GitHub, Quay, Google, Microsoft and Amazon public registries.

## What's refused

| | What to do |
|---|---|
| Swarm: `docker swarm init` and `join` | The engine is for one computer |
| Plugins | |
| Networks other than `bridge`, `host` and `none`, such as `overlay` and `macvlan` | Use a network made with `docker network create` |
| Host devices, and graphics cards | |
| A seccomp profile of your own | Leave it out |
| `docker search` | Search on the registry's web page |
| `docker import`, `docker checkpoint` | `docker load` takes images from `docker save` |
| `docker network prune --filter until=…` | `docker network prune` without the filter |
| Attaching over a WebSocket | `docker attach` doesn't use it |

A refusal looks like this in the terminal: `Error response from daemon: Doze Containers does not …`, followed by the reason.

## What's different

- **`docker ps` says a sleeping container is running.** Docker has no word for it. The label `dev.doze.state=sleeping` tells them apart. [Sleep and wake](/docs/containers/sleep/).
- **`docker top` needs `ps` in the image.** Very small images don't have it.
- **One platform per image.** Pulling an image for another platform replaces the one you have, and `docker push` sends only that one. To publish an image for several platforms, use `docker buildx build --push`.
- **`--restart always` begins with the engine's Linux machine**, not when you log in. The engine starts when something connects to it.
- **`chown` in a shared folder does nothing on a Mac.** [Files and disk](/docs/containers/files-and-disk/).
- **The older builder skips some options.** You have it only if your `docker` has no buildx. [Run and build](/docs/containers/run-and-build/#build-your-own).

## `dzc` isn't `docker`

`dzc` takes the options people use most, and refuses the rest rather than guess. It has no `build`, `push`, `login`, `cp`, `network`, `volume` or `compose`. In `-v`, it knows `:ro` and `:rw`; `docker` also accepts `:cached`, `:delegated` and `:z`, and so does the engine. When `dzc` says it doesn't know something, type the same line with `docker`.

## Test libraries and editors

Programs that use Docker's libraries follow `DOCKER_HOST`, the variable that `dzc shell-init` sets. Start them from a shell that has it.

Some don't look at it, or are started from the Dock and have no shell. Those open `/var/run/docker.sock`. `dzc default` puts the engine there: [For programs that look in one place only](/docs/containers/install-alone/#for-programs-that-look-in-one-place-only).

`dzc doctor --docker` prints the table of what works, for the version you have.

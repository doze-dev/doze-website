---
title: Files and disk
lead: Keep a container's data, share a folder with it, and get your disk space back.
---

What a container writes to its own files lasts as long as the container. Remove it and they're gone. For anything you want to keep, there are two ways: a volume, or a folder of yours.

| | A volume | A folder of yours |
|---|---|---|
| Written as | `-v orders:/data` | `-v ~/code/shop:/app` |
| Lives | inside the engine | where you put it |
| Good for | databases, package folders | code you're editing |
| Speed on a Mac | full | slower with many small files |

## Volumes

```sh
$ dzc run -d --name db -p 5432:5432 \
    -e POSTGRES_PASSWORD=app \
    -v orders:/var/lib/postgresql postgres:18
```

`orders` is made if it doesn't exist. Remove the container and start a new one with the same `-v`, and the data is there. If the image already has files at that path, a new volume starts with a copy of them.

A path alone, `-v /data`, makes a volume without a name. It goes when a `--rm` container ends, or with `dzc rm -v`.

In a doze project it's a block:

```hcl
container "db" {
  image = "postgres:18"
  port  = 5432
  env   = { POSTGRES_PASSWORD = "app" }

  volume "data" {
    path = "/var/lib/postgresql"
  }
}
```

[Your data](/docs/idea/data/) covers projects: where it is, how to reset it, how to back it up.

## A folder of yours

```sh
$ dzc run --rm -v ~/code/shop:/app -w /app node:24 npm test
```

The container sees the folder as it is, and what it writes there is in your folder. Add `:ro` to let it only read.

**Changes are noticed.** When you save a file on a Mac, a program in the container gets a real change event. File watchers and hot reload work without polling.

**The files are yours.** What a container creates belongs to you, whichever user it runs as. A `chown` inside succeeds and changes nothing. `chmod` does change the permissions.

**Which folders.** On a Mac, a container can have folders under `/Users`, `/Volumes`, `/tmp` and `/var/folders`. Anything else is refused. On Linux, any folder.

**macOS may ask.** The first time a container uses your Desktop, Documents, Downloads or an external disk, macOS asks whether that's all right. The container waits for your answer.

**If the folder isn't there**, `-v` makes it. Docker's longer form, `--mount`, refuses instead, which is what you want when a missing folder is a mistake.

> Give a container only folders it needs. One that has your whole home folder can change your whole home folder.

### Many small files

On a Mac, each file in a shared folder is fetched from outside the Linux machine. For source code you won't notice. For a folder with tens of thousands of small files, such as `node_modules`, it can be some fifty times slower than a volume. The engine warns when a shared folder has more than 10,000 files.

The cure is to put that one folder on a volume, on top of the shared one:

```sh
$ docker run --rm -it \
    -v ~/code/shop:/app \
    -v shop-modules:/app/node_modules \
    -w /app node:24 sh
```

Now your code is shared, and the packages stay on the fast side. As a bonus, packages built for Linux don't mix with the ones on your Mac. The same two lines work in a compose file.

### The docker socket

Some tools manage containers from inside one, and ask for `/var/run/docker.sock`. This works:

```sh
$ docker run --rm -v /var/run/docker.sock:/var/run/docker.sock \
    docker:cli docker ps
```

A container with the socket can start others with any folder of yours. Do it for tools you trust.

## What takes the room

```sh
$ dzc disk
```

It lists images, volumes, containers, build cache and logs, how big each is, and how much of it nothing uses. It wakes nothing.

```sh
$ dzc clean --dry-run      # what would go
$ dzc clean                # images no container uses
$ dzc clean --volumes      # and volumes no container uses
```

`dzc clean` asks before it deletes. With `--volumes` you have to type the word `volumes`, because a volume is data and an image can be pulled again. `-y` alone doesn't skip that. In a script, `-y --volumes --force` does.

`clean` never touches a doze project's containers or volumes, even when the project is down.

Two other things look after themselves. The build cache stops at 10 GB. A container's log stops at 512 MB, and the oldest half goes when it's full.

### On a Mac, one big file

Everything the engine holds is in one file, `~/.doze/containers/data/vm/data.img`. In Finder its size may look alarming. That's the size it could grow to. `dzc disk` shows what it really takes, and so does `du -h`. Space you free goes back to macOS a moment later.

Don't move, copy or edit that file while the engine is up. To start over with nothing, use `dzc uninstall --delete-data` and then `dzc install`.

## Copy files in and out

```sh
$ docker cp web:/etc/nginx/nginx.conf .
$ docker cp nginx.conf web:/etc/nginx/nginx.conf
```

`dzc` has no copy command. In [the terminal view](/docs/containers/the-terminal-view/), `d` then `f` browses a container's files, and `s` saves one.

## Back up a volume

A volume is easiest to copy through a container that has both the volume and a folder of yours:

```sh
$ docker run --rm -v orders:/data:ro -v "$PWD":/backup alpine \
    tar czf /backup/orders.tgz -C /data .
```

Stop the database first, or use its own tool, such as `pg_dump`. Files copied while a database writes them may not fit together.

## Limits

- Mount propagation (`rshared`, `rslave`) is accepted and has no effect on a Mac.
- `/proc` and `/sys` of the Linux machine can't be given to a container.
- Host devices and graphics cards can't be given to a container.

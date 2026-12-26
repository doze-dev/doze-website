---
title: Networking
lead: How to reach a container from your computer, how containers reach each other, and how a container reaches your computer.
---

The answer depends on who runs the container. A block in a doze project has a name of its own. A container you start by hand has a port on `localhost`, as with any Docker engine.

| From | To | Use |
|---|---|---|
| Your computer | a container you started | `localhost:<the port you published>` |
| Your computer | a block in a doze project | `<block>.<project>.doze` |
| A container | another on the same network | its name, such as `db:5432` |
| A container | your computer | `host.docker.internal` |

## Containers you start yourself

A container's ports are its own until you publish one:

```sh
$ dzc run -d -p 8088:80 --name web nginx:alpine
```

Now `localhost:8088` leads to port 80 inside. The part before the colon is a port of your computer, and it must be free. If it isn't, `dzc` names the container or program that has it and suggests another.

| You write | It answers |
|---|---|
| `-p 8088:80` | on every address of your computer, so also to others on your network |
| `-p 127.0.0.1:8088:80` | on your computer only |
| `-p 5353:53/udp` | UDP |

Both IPv4 and IPv6 work. Ports below 1024, such as 80, need no password, as long as you don't name an address: `-p 80:80` works and `-p 127.0.0.1:80:80` is refused on a Mac.

The engine listens on a published port even while the container sleeps. That's how [a connection wakes it](/docs/containers/sleep/).

To see where something is without remembering, use `dzc`, `dzc open web`, or `dzc open web --url` in a script.

### If you also have doze

With doze set up on your Mac, containers you start by hand get names too: `web.containers.doze`, and `api.market.containers.doze` for a service of a Compose project. `dzc names` lists them. The published ports work as before. How names work, and how to set them up, is in [Names and addresses](/docs/idea/names/).

## Containers in a doze project

You don't publish anything. The block says which port the program listens on inside:

```hcl
stack = "market"

container "db" {
  image = "postgres:18"
  port  = 5432
  env   = { POSTGRES_PASSWORD = "app" }
}
```

It answers at `db.market.doze:5432`. The port is the one the program is known by, and a second project can have its own database on 5432, because the names have different addresses. In the file, don't write the name out. Refer to the block, as in `container.db.address`, and doze also learns what needs what.

Some programs insist on `127.0.0.1`. `host_port` gives the container a port there as well:

```hcl
stack = "market"

container "db" {
  image     = "postgres:18"
  port      = 5432
  host_port = 5433
  env       = { POSTGRES_PASSWORD = "app" }
}
```

If you turn names off with `defaults { names = false }`, or [never set them up](/docs/idea/names/#before-its-done), blocks answer on `127.0.0.1` and their own port, and no two can share one.

A container of the project reaches the other blocks at the same `.doze` names. That works on a Mac. On Linux, a container can't reach another block of its project yet; `doze lint` warns when one tries. An `app` can, on both.

## Between containers

Containers on the same network find each other by name. Compose makes such a network for each project, so in a compose file `db` is simply `db:5432`. By hand:

```sh
$ docker network create shop
$ docker run -d --network shop --name db \
    -e POSTGRES_PASSWORD=app postgres:18
$ docker run --rm --network shop postgres:18 \
    pg_isready -h db
```

Use the port inside, not the published one. Between containers nothing needs publishing.

As with Docker, names don't work on the default network, the one you get without `--network`. `dzc run` has no `--network` option, so use `docker run` for this.

These networks exist: the default one, networks you make, `host`, `none`, and sharing another container's (`--network container:db`). Others, such as `overlay` and `macvlan`, are refused.

## From a container to your computer

Say your API runs on your computer at port 3000, and a container has to call it. Inside a container, `localhost` is the container itself. Your computer is `host.docker.internal`:

```sh
$ docker run --rm curlimages/curl \
    http://host.docker.internal:3000/
```

`gateway.docker.internal` and `host.containers.internal` mean the same, and so does `host-gateway` in `--add-host`.

**On a Mac** this reaches everything your computer serves, including a program that listens only on `127.0.0.1`, which most development servers do. `docker build` steps can use it too.

**On Linux** it reaches programs that listen on every address. One that listens only on `127.0.0.1` isn't reached, so start it on `0.0.0.0`.

## Names outside

Containers look names up the way your computer does. On a Mac that includes the names a VPN brings. To ask another server, use `docker run --dns 1.1.1.1 …`.

## When the addresses clash

Each network you make gets a range of private addresses. If a range is also used by your office or your VPN, some machines there become unreachable. `dzc doctor` tells you when ranges overlap. Give the engine another one:

```sh
$ dzc settings addresses 10.210.0.0/16
```

It counts for networks made from then on. The ones you have keep their range until you remove them. [The setting](/docs/containers/settings/#addresses-for-new-networks) says what's allowed.

## It doesn't answer

Go through these in order:

1. **Is it published?** `dzc` shows the address. No address means no `-p`.
2. **Is it running?** If it has ended, `dzc logs` usually says why.
3. **Is it listening where it should?** `dzc top`, then `d`, shows the ports the program really listens on. If you published 3000 and it says 8080, change the `-p`.
4. **Does it listen for others?** A program that listens on `127.0.0.1` inside a container hears only itself. That's the most common cause with development servers. Start it on `0.0.0.0`, often with an option like `--host 0.0.0.0`.
5. **Is it ready?** A database may need some seconds after it starts. The engine holds your connection meanwhile, up to two minutes.

---
title: Names and addresses
lead: Every part of a project has an address of its own, such as db.shop.doze. It’s the same on every computer, and it’s there before the program is.
---

On most laptops `localhost:3000` means "whatever started first". Two projects can't both have it, so one moves to 3001, and then everybody's settings differ.

doze gives each part a name instead:

```text
      db . shop . doze : 5432
      │     │      │      │
      │     │      │      └─ the port it's always known by
      │     │      └──────── the same for every project
      │     └─────────────── the project (its stack name)
      └───────────────────── the block in doze.hcl
```

Each name has an address to itself. So `db.shop.doze:5432` and `db.blog.doze:5432` are two databases, both on the port Postgres is known by, both running at once.

You rarely type them. `container.db.url` in `doze.hcl` puts the right one into your program. They're there for everything else: your browser, a database tool, `curl`.

## The one-time set-up

Your computer has to learn that names ending in `.doze` are doze's to answer. That's a change to the system, so it takes your password, once for the whole computer.

In the app, choose **Set up** beside **Names and https**. Or:

```sh
$ doze doctor --fix
```

To see exactly what it will do, without doing it:

```sh
$ doze doctor --fix --dry-run
```

It does three things. It points `.doze` lookups at doze, and leaves every other lookup alone. It lets doze answer on the usual web ports. And it adds doze's own certificate authority, so https works without a warning. [What doze puts on your computer](/docs/idea/on-your-computer/) lists every file, and `doze dns-setup --uninstall` takes them away.

Names are only for your computer. Nobody on your network can look them up, and doze turns away anyone who tries to connect from outside.

### Before it's done

Names are on in every project, and you never have to ask for them. But a computer without the set-up can't find them. doze notices, and runs the project at `127.0.0.1` instead, each block at its own port. Every address it hands out is then one that works, so there's nothing to change in `doze.hcl`. `doze up` and `doze status` say so at the end:

```text
› .doze names aren't set up on this machine, so everything is at
127.0.0.1 and its port. To use names: doze dns-setup (one password),
then doze up
```

On `127.0.0.1` a port can belong to one block only. If two of yours want the same, or a container wants one below 1024, doze picks another and tells you:

```text
! b is at port 47833 here, not 47832, which is a's: without .doze
names both would be at 127.0.0.1:47832
```

Containers and modules make way. The `port` of an `app` or a `service` stays as you wrote it, unless two of them ask for the same one: then the second moves. Give a container a `host_port` if its port there has to stay the same. After the set-up, the next `doze up` starts the project again with its names. If you have a tool that connects to `127.0.0.1:5432` by then, give it the name, or give the container a [`host_port`](#which-port-is-which).

## Going without names

```hcl
defaults {
  names = false
}
```

You only need this if you want a project to do without names on a computer that has them. Everything is then at `127.0.0.1`, told apart by port. `container.db.url` changes with it, so your programs need no edit.

| | With names | Without |
|---|---|---|
| **Database** | `db.shop.doze:5432` | `127.0.0.1:5432` |
| **Web page** | `http://web.shop.doze` | `http://localhost:3000` |
| **Two projects on one port** | Fine | One has to move |
| **https** | Yes | No |
| **Your own domains** | Yes | No |
| **Set-up** | Once, with a password | None |

Here doze moves nothing: if two blocks in the file have the same port, `doze lint` says so. A container with a port below 1024, such as a web server at 80, needs a [`host_port`](#which-port-is-which) then, for example `host_port = 8080`: your system keeps the low ports to itself. Between two projects, the one that starts second can't have the port, and doze tells you who does.

To decide for one start only, use a variable: `names = var.names`, and then `doze up --var names=false`. The environment variable `DOZE_ZONE=off` turns names off whatever the file says. A build server needs neither: it isn't set up for names, so doze does without them there.

## Web pages need no port

For web pages there's a front door on the usual ports, 80 and 443. It looks at the name you asked for and passes you on.

```text
 http://web.shop.doze ──┐
 http://api.shop.doze ──┼─▶ doze, on port 80 ─▶ the right program
 http://web.blog.doze ──┘
```

So it's `http://web.shop.doze`, though `port` in the file says 3000. `web.shop.doze:3000` works too.

There are also pages that list things. `http://shop.doze` has every part of the shop, with links. `http://containers.doze` has your containers.

If another program already has port 80, such as a web server you installed, the front door can't open. Names still work with their port: `http://web.shop.doze:3000`.

### https

`https://web.shop.doze` works as well, with nothing to configure. doze makes a certificate for each name as it's needed, signed by an authority that exists only on your computer.

Browsers trust it after the set-up. Some languages keep a list of their own and don't look at the system's, so doze tells the programs it starts where to find its authority, through the variables that Node, Python, OpenSSL and others read. [https and your own domains](/docs/guides/https-and-domains/) has the details, and what to do for a program you start yourself.

## Which port is which

Most confusion about addresses is about ports. There are up to three.

| Port | Who has it | Where it comes from |
|---|---|---|
| **The one you use** | doze | `port` in the file |
| **The program's own** | Your program | doze picks a free one and passes it as `$PORT` |
| **One on 127.0.0.1** | doze | The same `port` for an app; `host_port` for a container |

doze can't hold a port for a sleeping program if the program holds it itself. That's why your program is given another one, and has to listen on `$PORT`.

And this is what's on `127.0.0.1`, for tools that can only go there:

| Block | With names on |
|---|---|
| `app` or `service` with `port = 3000` | `127.0.0.1:3000` as well, if it's free |
| `container` with `port = 5432` | Its name only |
| `container` with `host_port = 15432` | `127.0.0.1:15432` as well |

A container isn't put on `127.0.0.1` unless you ask, so that it can't take a port from something you had there before. When you do want it:

```hcl
container "db" {
  image     = "postgres:18"
  port      = 5432
  host_port = 5432
}
```

If an app's port on `127.0.0.1` is taken, the app starts anyway. `doze status` says *by name only* beside it.

## Names that belong to more than one project

| Name | What it is |
|---|---|
| `aws.doze`, `kafka.doze` | The AWS or Kafka module of whichever project came up first. For one-off commands; in a program, use the full name |
| `postgres-18.shared.doze` | A container that [several projects share](/docs/idea/sharing/). It also has a name in each |
| `web.containers.doze` | A container you started yourself, called `web`. On a Mac only, for now |

Two projects can't have the same name while both run. The second is refused, and the message says which folder has it. Change `stack` in one of them.

## Your own domains

Some programs need a real-looking address, because of a cookie or a sign-in page. An `app` can have one:

```hcl
app "web" {
  run     = "npm run dev"
  port    = 3000
  domains = ["dev.example.com"]
}
```

```sh
$ doze trust
```

`doze trust` asks for your password and leads the name to your computer, for you only. When the project isn't running, the name goes where it does for everyone else.

## From inside a container

A container has its own `localhost`, so an address on your computer means something else in there. When a container's block reads another block's address, doze gives it one that works from inside. On Linux a container can't reach the project's other blocks yet; `doze lint` warns when a file relies on it. [Networking](/docs/containers/networking/) has the whole picture.

## When a name doesn't open

1. **Is the project up?** Names exist while it is. After `doze down` they lead nowhere.
2. **Is the set-up in place?** `doze doctor` tells you. On a Mac it also puts back what a system update removed, without asking for the password.
3. **Did you try it before it existed?** Some systems remember for a few seconds that a name wasn't there. Wait and try again.
4. **On Linux, who looks up names?** If it's neither systemd-resolved nor a running dnsmasq, your system can't send one ending to doze. `db.shop.doze` can't work there, so go without names.
5. **Is there a VPN or a proxy?** Some send every lookup or every web request elsewhere. Leave `.doze` out of them.

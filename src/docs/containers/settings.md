---
title: Memory, proxies and mirrors
lead: The engine's settings. Most people never touch them; a company network or a very small laptop are the usual reasons.
---

```sh
$ dzc settings
```

Without anything after it, `dzc settings` shows them all. With a name and a value it changes one. The change is kept, and nothing is stopped or started by it.

| Setting | Default | A change counts from |
|---|---|---|
| [`memory`](#memory-and-processors) | your Mac's memory less a quarter | the next time the Linux machine wakes |
| [`cpus`](#memory-and-processors) | four fifths of your processors | the next time the Linux machine wakes |
| [`warm`](#how-long-the-linux-machine-stays-up) | 30 minutes | now |
| [`proxy`](#a-proxy) | what your computer is set to | the next download |
| [`mirrors`](#mirrors-of-docker-hub) | none | the next pull |
| [`insecure`](#registries-without-a-good-certificate) | none | the next pull or push |
| [`addresses`](#addresses-for-new-networks) | `172.16.0.0/12` on a Mac | the next network you make |

The same settings are in [the terminal view](/docs/containers/the-terminal-view/), and in the doze app if you have it. They belong to the engine, so they're the same for every project.

## Memory and processors

```sh
$ dzc settings memory 8g
$ dzc settings cpus 4
```

On a Mac these are limits for the Linux machine, not an amount set aside. It starts small, with 2 GB and up to 4 processors, and takes more when containers need it. When it rests, it gives all of it back.

| | You can write | |
|---|---|---|
| `memory` | `8g`, `1.5g`, `6144m`, `auto` | At least 2 GB, at most what your Mac has |
| `cpus` | a number, `auto`, `all` | |

`auto` is the default. For memory it leaves at least 4 GB to macOS.

To have it now, put the machine to sleep. It asks first if containers are awake.

```sh
$ dzc sleep
```

If a container ends without a reason of its own, or says "killed", it may have run out of memory. `dzc doctor` says when the machine is short.

On Linux there's no machine in between, so both settings are refused. Containers use what your computer has. To limit one container on either system, use `docker run --memory 512m --cpus 2`.

## How long the Linux machine stays up

```sh
$ dzc settings warm 5m
```

After the last container has ended or gone to sleep, the machine stays for this long, so that the next start is quick. `off` ends it at once, `always` never does. Any time such as `30s`, `10m` or `1h` works. It ends sooner when macOS runs short of memory. This one is for a Mac only.

## Behind a company network

Three things may be in the way: a proxy, a rule against Docker Hub, and the company's own certificates.

### A proxy

Usually there's nothing to do. On a Mac the engine uses the web proxy from System Settings, and notices when it changes. On Linux it uses `HTTPS_PROXY`, `HTTP_PROXY` and `NO_PROXY` from its own service, not from your shell. To say it yourself:

```sh
$ dzc settings proxy http://proxy.example.com:3128
$ dzc settings proxy --bypass localhost,.example.com
```

| You write | Means |
|---|---|
| `proxy <URL>` | Use this one |
| `proxy system` | Use what the computer is set to (the default) |
| `proxy off` | Use none |
| `--https <URL>` | Another one for https |
| `--bypass <list>` | Go straight to these hosts, domains (`.example.com`) and ranges. `none` empties it. |
| `--containers yes` | Give the proxy to containers as well |

The proxy is for the engine's own downloads. Containers don't get it unless you say `--containers yes`. Then every new container has the usual variables set. A proxy that runs on your Mac's `127.0.0.1` is handed to them in a form that works from inside. Builds always get it.

If the URL has a password, it's kept in the engine's settings file, which only you can read, and it's shown as `***`. With `--containers yes`, containers can read it.

Automatic proxy files (PAC) aren't read, and SOCKS proxies are refused. Write the address out instead.

### Mirrors of Docker Hub

A mirror is a copy of Docker Hub that your company runs, or one nearer to you.

```sh
$ dzc settings mirrors https://hub.example.com
```

Give several, up to 16, and they're tried in that order. Docker Hub itself comes last. The line replaces the whole list; `none` empties it. Mirrors are for pulling from Docker Hub. Other registries, pushes and logins go straight.

### The company's certificate

Some networks open secure connections and close them again with their own certificate. Pulls then fail with a certificate error. Add the company's certificate to your computer's own trust store: Keychain Access on a Mac, your distribution's tool on Linux. The engine uses that store, and needs no restart. If your browser is happy, the engine usually is too.

Docker's `certs.d` folder isn't read, and signing in with a client certificate isn't possible.

### Registries without a good certificate

For a registry on your own network with a self-made certificate, or none:

```sh
$ dzc settings insecure registry.local:5000
```

It's asked over https without checking the certificate, and then over plain http. The line replaces the whole list; `none` empties it.

> Anyone on the network between you and such a registry can change what you pull. Add only machines you trust, on networks you trust.

A registry on `localhost` needs no setting.

## Addresses for new networks

```sh
$ dzc settings addresses 10.210.0.0/16
```

Each network of containers gets a piece of this range. Change it when [it clashes with your office or VPN](/docs/containers/networking/#when-the-addresses-clash). It has to be a private range, between `/8` and `/20` in size, and not in `198.19.0.0/16`, which doze uses for names. `default` goes back to `172.16.0.0/12` and then `192.168.0.0/16` on a Mac, and `10.208.0.0/12` and then `10.224.0.0/12` on Linux.

Networks you already have keep their addresses.

## Where they're kept

In one file, readable only by you: `~/.doze/containers/data/state/settings.json` on a Mac, and `/var/lib/doze-containers/state/settings.json` on Linux. Change it with `dzc settings`, not by hand. If the engine can't read a value, it uses the default for that one and keeps your file as `settings.json.unreadable`.

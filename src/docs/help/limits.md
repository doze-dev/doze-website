---
title: Limits
lead: What doze doesn't do, or not yet, so you find out here and not halfway through.
---

doze is before its first public release, a beta. Its commands and its file format can still change, and releases will say when they do. It's for developing and testing on your own computer, never for production.

## At a glance

| | Mac | Linux | Windows |
|---|---|---|---|
| Commands | yes | yes | no |
| The app | Apple silicon, macOS 14 or later | not offered | no |
| Menu bar | yes | no | no |
| `container` blocks | macOS 26 or later | yes | no |
| Containers that reach other blocks | yes | no | no |
| `.doze` names for your project | yes | yes, with systemd-resolved or dnsmasq | no |
| `.doze` names for containers you start yourself | yes | no | no |
| `kafka` and `aws` | yes | yes | no |

## Mac

- **Apple silicon only.** There are no builds of the app, the container engine or the modules for Macs with Intel processors.
- **Containers need macOS 26.** On macOS 14 and 15 everything else works.
- **All containers share one virtual machine.** It takes three quarters of the Mac's memory at most, and only what's used. You can [change that](/docs/reference/settings/#the-container-engine).
- **Images for Intel processors** (`linux/amd64`) run through translation: slower than their own kind, and a few programs don't run at all.

## Linux

- **A container can't reach your project's other blocks.** Your apps reach your containers, but a container can't call an app or another container through what `doze.hcl` gives it. `doze lint` warns when a file needs that. Containers on one Docker network do reach each other.
- **Names need systemd-resolved or dnsmasq.** With anything else, blocks are at `127.0.0.1` and their port.
- **Repairs ask for your password.** On a Mac, a helper makes small ones without it.
- **The container engine is a system service,** and whoever is in its group could take over the computer through it, as with Docker's group.
- **There's no virtual machine,** so the engine's `memory` and `cpus` settings don't exist.

## Windows

There's no doze for Windows today. Some of its code runs there, but containers don't, a project can't be stopped with `doze down`, and there are no builds of the modules. The Linux version in WSL may work, and we haven't tested it.

## Projects

| Limit | |
|---|---|
| After a restart of the computer | Projects stay down until `doze up` |
| Another computer | A project runs on one machine. Nobody else can connect to it |
| Backups | Only when you run [`doze backup`](/docs/idea/data/#keep-a-copy): there's no schedule. The data sleeps while it's copied, and the file isn't encrypted |
| A new major version | `doze restore` doesn't turn a database's files into those of another version. [Use a dump](/docs/guides/databases/#to-another-major-version) |
| `container` blocks | No build, no `restart`, no `watch`. To rebuild your own code when it changes, use an `app` |
| `watch` | doze looks at the files about once a second, less often after a quiet minute |
| `download` in a `service` | `.tar.gz` or a single program, not `.zip` |
| `count` | 10,000 copies |
| Connections | A program that talks to its database all the time keeps it awake |

### Waking has a price

The first connection waits for the program to start. A program that gives up quickly needs a longer connection timeout. What was only in a program's memory is gone after a sleep, as after any stop.

### UDP

doze can wake a program for a UDP packet, but UDP has no connections to wait on. While the program wakes, it keeps 64 packets, up to 256 KB, for 30 seconds, and drops the rest. It keeps track of 1,024 clients at a time.

## Containers

- No graphics cards or other devices of your computer.
- Bridge networks only: not `host`, `macvlan` or overlay networks. No Swarm.
- `dzc` and `doze containers` can't sign in to a registry. Use `docker login` and `docker pull`, pointed at doze's engine.
- Which parts of Docker's interface work is listed in [Compatibility](/containers/compatibility/), call by call.

### Shared containers

Everybody who shares a container shares what's inside: users, databases, and one version. A `doze reset` by one would affect all, so doze refuses it there and has [another command](/docs/idea/sharing/#who-may-stop-it) for it.

## kafka

- One broker. Nothing is copied to a second one, so you can't test the loss of a broker.
- Like Kafka, it doesn't wait for the disk before it confirms a message. A power cut can lose the last moment.
- What it speaks, version by version, is in [Compatibility](/broker/compatibility/).

## aws

- Not every service, and not every call of the ones it has. [AWS coverage](/cloud/aws/) lists each one. A call that isn't built says so, or is accepted with a warning.
- Mail and text messages aren't delivered. You read them in its console.
- It isn't as strict as AWS everywhere: a permission that works here can still be missing there. Test against the real thing before you release.

## Something else missing?

Tell us what you were trying to do, at [doze's issues](https://github.com/doze-dev/doze/issues). That decides what comes next.

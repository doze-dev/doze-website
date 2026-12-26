---
title: Install
lead: One app or one command, then one password if you want names. Here is what goes where, and how to check it worked.
---

> The first public release, the beta, isn't out yet. The [download page](/download/) always shows the current way to get doze, and how to hear the day it's ready. This page is what installing it does.

## What you need

| | A Mac | Linux |
|---|---|---|
| **Machine** | Apple silicon | Intel, AMD or Arm |
| **System** | macOS 14 or later. Containers need macOS 26 or later | A distribution with systemd is easiest: names and containers are set up as its services |
| **You get** | The app, with the `doze` command inside it | The `doze` command |
| **Containers run** | In one small Linux machine that doze starts and stops for you | Directly, with no virtual machine |

You don't need Docker. If you have it, keep it: doze doesn't touch it. On Windows, doze can't run containers yet, so there's nothing to download for it.

You also need whatever your own code needs. doze runs `npm run dev` or `go run .` as you would, so Node or Go has to be there already.

## On a Mac

1. Get Doze.app from the [download page](/download/) and open it.
2. The first page lists what is ready on this Mac. Each line has a button if something is missing.
3. Say yes to the names, or leave them for later.

| The checklist | What it's for | Password |
|---|---|---|
| **Command line** | Makes `doze` work in your terminal | Only if the app has to add it itself |
| **Names and https** | Addresses such as `shop.doze`, and https your browser trusts | One, plus the Mac's own question about the certificate |
| **Container engine** | Runs images. The app puts it in your own folder and starts it | None |
| **Where docker points** | Whether your `docker` command talks to doze's engine. Optional | Only to make doze the default for the whole Mac |

Before anything asks for your password, you can read exactly what it's going to do. [What doze puts on your computer](/docs/idea/on-your-computer/) has the whole list, file by file.

## On Linux

There's no app window to set things up, so you do it with two commands. Each asks for your password once.

```sh
$ doze containers install
$ doze doctor --fix
```

The first sets up the container engine. It adds you to a group called `doze-containers`, so log out and in again afterwards. Anyone in that group can control containers, and through them the machine, just as with Docker's group.

The second sets up [names and https](/docs/idea/names/#the-one-time-set-up). It works where systemd-resolved or a running dnsmasq looks names up, which most desktop distributions have.

Both take `--dry-run`, which shows what would happen and does nothing.

## Check that it worked

```sh
$ doze version
$ doze doctor
```

`doze doctor` looks at each part of the set-up and says what each missing one needs. `doze doctor --fix` sets up names and https, with one password. The container engine has a command of its own, `doze containers install`; on a Mac, opening the app does it too.

## Without the names

You can say no to the password. Everything still runs, at `127.0.0.1` and a port, as you may be used to. You don't have to write anything for it: doze sees that the names aren't set up, and says so when a project starts.

What you give up: two running projects can't use the same port, and there's no https. [Names and addresses](/docs/idea/names/#before-its-done) has the details, and you can change your mind whenever you like.

## Only one of the tools

The container engine, the Kafka broker and the AWS APIs can each be used without doze:

- [The container engine](/docs/containers/install-alone/), with the command `dzc`
- [The Kafka broker](/docs/kafka/alone/)
- [The AWS APIs](/docs/aws/alone/)

If you install doze, you have all three and don't need these.

## Updating and removing

`doze update` moves you to the newest release, or says how to get it when it can't do it itself. Projects that are running move over too, which stops their programs for a moment. `doze update --dry-run` tells you what it would do.

To take doze off your computer, follow [Uninstall](/docs/help/uninstall/).

## Next

[Your first project](/docs/start/first-project/) starts from an empty folder. If you already have a project, go to [A project you have](/docs/start/your-own-project/).

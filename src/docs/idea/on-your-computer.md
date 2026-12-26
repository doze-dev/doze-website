---
title: What doze puts on your computer
lead: Everything that runs, everything that’s stored, everything that needs your password, and everything that goes over the network. There’s nothing else.
---

doze starts programs, answers web addresses and asks for a password. You should be able to know exactly what it does with that. This page is the whole list.

## In short

- Your projects run as you, with your rights and no more.
- Nearly everything is in one folder, `~/.doze`.
- One password is asked for, for names and https. You can say no.
- There's no account, and no usage report.

## What runs

| Program | When | What it does |
|---|---|---|
| One doze process for each project | From `doze up` to `doze down` | Holds the addresses; starts, watches and stops the project's programs |
| Another for shared containers | While a project uses one, and ten minutes more | The same, for [containers that projects share](/docs/idea/sharing/) |
| The container engine | When a container is needed | Runs containers. On a Mac it starts a small Linux machine, and stops it when the containers have been asleep for a while |
| The app | While you have it open, or in the menu bar | Shows it all. Projects run without it |
| The network helper | On a Mac, always, once names are set up | Gives `.doze` names their addresses |
| The repair helper | On a Mac, for a few seconds when needed | Puts names back when the system has lost them |

Everything else you see is yours: your apps, your databases.

After a restart of your computer, projects don't start by themselves. `doze up` brings one back, or the app, which offers to start it as it was.

## What's stored

All in `~/.doze`, or wherever `DOZE_HOME` says:

| | |
|---|---|
| `projects/` | A folder for each project: data, logs, what's running |
| `containers/` | The container engine, with its images and volumes |
| `modules/`, `downloads/` | Programs it has fetched, shared by all projects |
| `registry/` | Copies of the lists of modules |
| `ca/` | Its own certificate authority. The key never leaves your computer |

In your project there's `.doze/`, a small record of what has run. The Mac app keeps its own few settings in `~/.doze` too.

## What needs your password

### Names and https

`doze doctor --fix`, or **Set up** in the app. It's done once, and can be undone. On a Mac these files are added:

| File | What it's for |
|---|---|
| `/etc/resolver/doze` | Sends lookups for `.doze`, and only those, to doze |
| `/Library/PrivilegedHelperTools/dev.doze.netd` | The network helper |
| `/Library/LaunchDaemons/dev.doze.netd.plist` | Starts it with the Mac |
| `/Library/LaunchDaemons/dev.doze.fixd.plist` | Starts the repair helper when it's asked for |
| `/usr/local/bin/doze` | Only if your terminal can't find `doze` |

doze's certificate authority is also added to the System keychain. macOS asks about that itself, in a second window.

On Linux:

| What | What it's for |
|---|---|
| A setting for systemd-resolved, or a file for dnsmasq | Sends lookups for `.doze` to doze |
| A network interface, `doze0`, that exists only on your computer | The address those lookups go to |
| Services for systemd | Keep the two there after a restart |
| A kernel setting | Lets your own programs use ports 80 and 443 |
| A few marked lines in `/etc/hosts` | Names such as `aws.doze` |
| The certificate authority, in your system's list | So that https is trusted |

See the script before it runs, or take it all away:

```sh
$ doze dns-setup --dry-run
$ doze dns-setup --uninstall
```

### What the helpers can do

The network helper starts with the system's rights, because giving out addresses needs them, and gives those rights up straight away. The repair helper does three things only: put the resolver file back, have the system read it again, and start the network helper. It does them for you and for no other user, and ends when it's done. It exists because system updates tend to remove such files, and you'd otherwise be typing your password for it.

### Other times

| When | Why |
|---|---|
| `doze trust` | You gave an app [a domain of your own](/docs/idea/names/#your-own-domains), and it has to lead to your computer |
| `doze containers install`, on Linux only | The container engine is a system service there |
| `doze containers default` | You want every Docker tool on the computer to use doze's engine |

On a Mac the container engine needs no password. It's an ordinary program of yours that macOS starts when it's needed.

## Who can reach your projects

Only you, from your computer. Programs listen on addresses that exist only there, and doze turns away a web request that comes from another machine. Someone on the same Wi-Fi can't open your shop.

Two exceptions are up to you. A program you write can listen on every address if you tell it to, with `direct = true`. And on Linux, anyone in the group `doze-containers` can control the containers, which is as good as having the whole machine.

Inside, there are no walls between your projects. An `app` can read whatever you can read, as if you had started it in a terminal.

## What goes over the network

doze itself connects to:

| Where | When | What for |
|---|---|---|
| `registry.doze-dev.com` and GitHub | A project needs a [module](/docs/idea/modules/) you don't have | The module |
| The same | At most once a day, after a command in a terminal | To see whether there's a newer doze or module |
| Docker Hub, or the registry in the image's name | A container needs an image you don't have | The image |
| An address in `doze.hcl` | A `service` has a `download` | That program |

The daily check sends nothing about you or your projects. To turn off the one for a newer doze, set `DOZE_NO_UPDATE_NOTIFIER=1`. It's also off on build servers, where `CI` is set.

Nothing else is sent: no statistics, no crash reports. `doze bug` writes a report to a file, for you to read and to send yourself if you want.

What your own programs send is up to them.

When everything has been fetched, doze works [without a network](/docs/guides/offline/).

## Passwords and secrets

Passwords written in `doze.hcl` can be read by everyone who has the file. That's fine for a database that only you can reach, and wrong for a real key. For those, use `env("NAME")` or a variable marked `sensitive`. doze doesn't show a sensitive value in its messages or in the app. [Settings and secrets](/docs/guides/env-and-secrets/) says more.

Your program does get the value, of course. If it prints it, it's in the log.

## Taking it all away

[Uninstall](/docs/help/uninstall/) has the steps in the right order. Your projects aren't touched: their code still runs the way it did before doze.

If you've found a security problem, the [security page](/security/) says how to tell us.

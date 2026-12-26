---
title: Files and ports
lead: Everything doze puts on your computer, where it is, and every port it uses. For taking it off again, see Uninstall.
---

doze keeps nearly everything in one folder, `~/.doze`. A one-time set-up, which asks for your password, adds a few system files.

## In your project

| File | What it is | In git? |
|---|---|---|
| `doze.hcl` | Your project, and any `*.doze.hcl` beside it | yes |
| `doze.lock` | The exact modules and downloads, with checksums | yes |
| `*.override.doze.hcl`, `*.auto.doze.vars` | One person's changes and values | usually not |
| `.env` | Values for `env()` | no |
| `.doze/state.json` | Which tasks ran, and with what | no |

## In ~/.doze

`DOZE_HOME` or `home` in `doze.hcl` puts it elsewhere.

| Path | What it is |
|---|---|
| `projects/<folder>-<hash>/clusters/<name>/` | A block's own data, what `$DATA` points to |
| `projects/<folder>-<hash>/logs/<name>/` | Its output, the last runs |
| `projects/<folder>-<hash>/run/` | Sockets, `doze.log` (what doze itself did for this project) and `journal.jsonl` (what woke and slept, and why) |
| `backups/<stack>/` | What `doze backup` wrote, and what a restore replaced. Kept until you delete them |
| `restores/` | A note while a restore is under way, so that it can be undone if it's cut short |
| `shared/` | The same, for [shared](/docs/idea/sharing/) containers |
| `modules/`, `downloads/`, `registry/` | Modules, what a `download` fetched, and the signed list of modules |
| `ca/` | doze's certificate authority. Its key never leaves your computer |
| `containers/data/` | On a Mac: images, containers and volumes |
| `containers/logs/engine.log` | The container engine's log |
| `desk/` | The app's settings and its log |
| `reports/` | What `doze bug` wrote |
| `names.json`, `routes.json`, `domains.json` and other small files | Which project has which name |

On Linux the container engine keeps its images in `/var/lib/doze-containers` instead.

> A container's volume isn't under `clusters/`. It's inside the container engine, named after the project, the block and the volume.

## What the set-up adds

`doze doctor --fix`, the same thing as `doze dns-setup`, makes `.doze` names open, with https. It adds files outside your home folder. `doze dns-setup --dry-run` shows the whole script first.

### On a Mac

| Path | What it's for |
|---|---|
| `/etc/resolver/doze` | Tells macOS to ask doze about names ending in `.doze` |
| `/etc/resolver/<your domain>` | The same for each of your own [`domains`](/docs/guides/https-and-domains/) |
| `/Library/LaunchDaemons/dev.doze.netd.plist`, `/Library/PrivilegedHelperTools/dev.doze.netd` | A helper that gives each name an address of its own |
| `/Library/LaunchDaemons/dev.doze.fixd.plist` | Runs a second, small helper that makes later repairs without asking for the password again |
| `/var/log/doze-netd.log`, `/var/log/doze-fixd.log` | Their logs |
| `/var/run/doze-fixd.sock`, `/var/run/doze-fixd.state` | How doze talks to the second one |
| the System keychain | doze's certificate authority, trusted, so https works |
| `/usr/local/bin/doze` | A link to doze, only if your terminal didn't find it |

The container engine has one file of its own, and needs no password: `~/Library/LaunchAgents/dev.doze.containers.plist`.

`doze containers default` changes `/var/run/docker.sock`, if you ask for it.

### On Linux

| Path | What it's for |
|---|---|
| a file in `/etc/dnsmasq.d/`, or a setting of systemd-resolved | Sends names ending in `.doze` to doze |
| `/etc/systemd/system/doze-names.service` | Keeps that in place after a restart, with a network interface named `doze0` |
| `/etc/systemd/system/doze-netd.service`, `/usr/local/libexec/doze-netd` | The helper that gives each name its address |
| `/etc/sysctl.d/60-doze.conf` | Lets your user listen on ports 80 and 443 |
| a marked part of `/etc/hosts` | Names, for programs that read only that file |
| `/usr/local/share/ca-certificates/doze-local-ca.crt` or `/etc/pki/ca-trust/source/anchors/doze-local-ca.crt` | doze's certificate authority, trusted |

The container engine is a system service, `doze-containers`. Its log is in `journalctl -u doze-containers`, its data in `/var/lib/doze-containers`, its socket in `/run/doze-containers`, and its programs in `/usr/libexec/doze-containers` or `/usr/local/lib/doze-containers`. It adds a group, `doze-containers`: who's in it may use the engine.

## Ports

| Port | Who listens | When |
|---|---|---|
| 80 and 443 | doze's front door: it takes `http://` and `https://` for every name to the right place | while the app is open or a project is up |
| 5323 | doze, answering for `.doze` names. Only on your computer | the same |
| the `port` of an app or service | doze, at the block's name, and on `127.0.0.1` if nothing else has that port there | while the project is up |
| the `port` of a container, and of each [`port` block](/docs/reference/doze-hcl/#more-ports) in it | doze, at the container's name. On `127.0.0.1` only with a `host_port` | while the project is up |
| 9092 | a `kafka` module, unless you give another `port` | while the project is up |
| 4566 | an `aws` module, unless you give another | while the project is up |

With names, two projects can use the same port, because each name has its own address. Where names have no addresses of their own, on a computer that hasn't had the set-up or with `names = false`, every block is on `127.0.0.1` at its port instead, and there only one can have it. [Names and addresses](/docs/idea/names/#before-its-done) says what doze does about that.

A program behind doze listens too, on a free port of `127.0.0.1` that doze picks. That's the `$PORT` your app gets.

Run without doze, the module's programs have ports of their own: `doze-cloud aws` 4566 and its web console 4567, `doze-broker` 9092 and its schema registry 8081. See [aws on its own](/docs/aws/alone/) and [kafka on its own](/docs/kafka/alone/).

## Addresses

On a Mac, names get addresses in `198.19.0.0/17`, a range set aside for tests that isn't used on the internet. On Linux they're in `127.0.0.0/8`. Both exist only on your computer; nobody else on your network can reach them.

Containers have a network of their own. If it's in the way of an office network or a VPN, [change its range](/docs/reference/settings/#the-container-engine).

## What goes over the network

- Modules, and the list of them, from `registry.doze-dev.com`.
- Images, from the registries in your `doze.hcl`.
- What a `download` names.
- Once a day at most, a look for a newer doze, at `registry.doze-dev.com`. `DOZE_NO_UPDATE_NOTIFIER=1` turns it off.

Nothing about you or your projects is sent.

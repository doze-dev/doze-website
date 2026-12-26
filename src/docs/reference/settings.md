---
title: Settings
lead: What you can set outside doze.hcl. The app's few choices, the container engine's limits and network, and the environment variables doze reads.
---

How a project runs is written in its [`doze.hcl`](/docs/reference/doze-hcl/), so that everybody on the project gets the same. The settings here belong to your computer, and apply to every project on it.

## The app

Open them with ⌘, in the app.

| Setting | Values | Default | What it does |
|---|---|---|---|
| Mode | system, light, dark | system | The colours |
| List rows | compact, cosy, roomy | roomy | How high the lines of a list are |
| Open at login, in the menu bar only | on, off | off | The app starts with your computer, without a window. A project comes up only when you bring it up |
| Reopen the page I had, when the window opens | on, off | on | With off, the window opens on Home |

They're kept in `~/.doze/desk/prefs.json`.

## The container engine

In the app they're under Containers, Engine. In a terminal, `doze containers settings` shows them all, and a name and a value change one:

```sh
doze containers settings memory 8g
```

Changing a setting stops nothing. Some take hold later, as the table says.

| Setting | Values | Default | Takes hold |
|---|---|---|---|
| `memory` | `8g`, `6144m`, `1.5g` or `auto`. From 2 GB up to all your Mac has | three quarters of the Mac's memory, leaving at least 4 GB | when the virtual machine next wakes |
| `cpus` | a number, `auto`, or `all` | four fifths of them | when the virtual machine next wakes |
| `warm` | `30s`, `5m`, `1h`, `off`, `always` | `30m` | at once |
| `proxy` | `system`, an address, or `off` | `system` | the next download |
| `mirrors` | addresses of Docker Hub mirrors, in order, or `none` | none | the next pull |
| `insecure` | hosts, or `none` | none | the next pull |
| `addresses` | a private range such as `172.20.0.0/16`, or `default` | picked by doze | the next network made. The ones there are keep theirs |

### Memory and processors

On a Mac, containers run in one small virtual machine. `memory` is the most it may take. It starts small and grows as containers need it, so a high limit costs nothing by itself. On Linux there's no virtual machine, and these two settings are refused.

### warm

How long the virtual machine stays ready after its last container went to sleep. While it's warm the next container starts at once. With `off` it sleeps right away and gives its memory back; with `always` it never sleeps.

### proxy

With `system`, doze uses the proxy your computer uses. These go with an address:

| Flag | What it does |
|---|---|
| `--https <address>` | Another proxy for https |
| `--bypass <list>` | Hosts to reach without it, with commas. `none` empties the list |
| `--containers yes\|no` | Whether containers get the proxy too, in their variables |

```sh
doze containers settings proxy http://proxy.acme.com:3128 \
  --bypass localhost,.acme.com --containers yes
```

A password in the address is kept in the settings file and shown as `***`. A container given the proxy can read it. SOCKS proxies and automatic configuration (PAC) files don't work.

### insecure

Registries whose certificate isn't checked, or that have none, such as `registry.local:5000`. Only for one you run yourself.

There's more on each, with the reasons, in the container engine's own [settings page](/docs/containers/settings/).

## Environment variables

Set these in the shell where you run doze.

| Variable | What it does |
|---|---|
| `DOZE_HOME` | Where doze keeps everything. Without it, `~/.doze` |
| `DOZE_VAR_name` | The value of [`variable "name"`](/docs/reference/doze-hcl/#variable) |
| `DOZE_JSON=1` | As `--json` |
| `DOZE_YES=1` | As `-y` |
| `NO_COLOR=1` | As `--no-color` |
| `DOZE_ZONE` | `off`: no `.doze` names, whatever `doze.hcl` says. Blocks answer on `127.0.0.1`. `on`: use names, even if doze can't see that this computer is set up for them. Without it, doze looks for itself |
| `DOZE_NO_UPDATE_NOTIFIER=1` | Doesn't look for a newer doze |
| `DOZE_NO_INPUT=1` | `doze containers` commands ask nothing |
| `CI` | Set by most CI services. Turns off the look for a newer doze and the questions of `doze containers` |
| `DOZE_REGISTRY` | Where modules come from, in place of `registry.doze-dev.com`. An `https://` or `file://` address or a folder, or several with commas |

These concern the container engine. Most people never need them.

| Variable | What it does |
|---|---|
| `DOCKER_HOST`, `DOCKER_CONTEXT`, `DOCKER_CONFIG` | Read as `docker` reads them, to say which engine `docker` talks to and to find its settings |
| `DOZE_CONTAINERS_DATA` | Where the engine keeps images and volumes |
| `DOZE_CONTAINERS_RUN` | Where it puts its sockets |
| `DOZE_CONTAINERS_ASSETS` | Where its own files are |
| `DOZE_RELEASES_URL` | Where `doze containers install` gets the engine |

These exist for tests of doze itself, or for a computer where something else has its ports:

| Variable | What it does |
|---|---|
| `DOZE_ZONE_RESOLVER` | Another address for the program that answers for `.doze` names |
| `DOZE_ZONE_INGRESS`, `DOZE_ZONE_INGRESS_TLS` | Other addresses than ports 80 and 443 |
| `DOZE_APP_BUNDLE` | The app that `doze open` opens |

`HTTPS_PROXY`, `HTTP_PROXY`, `NO_PROXY` and `SSL_CERT_FILE` are respected when doze downloads something.

What doze gives to *your* programs, such as `$PORT` and `$DATA`, is under [app](/docs/reference/doze-hcl/#what-your-program-is-given).

---
title: Errors
lead: Every message id, what it means and what to do about it. Find yours with your browser's search, by its number.
---

An error from doze has an id, what went wrong, and a last line that says what to do:

```sh
error[DZ0302]: no doze.hcl here, or in a folder above
  fix: doze init
```

The id stays the same between releases, so you can search for it and use it in scripts. The number in the Exit column is the [exit code](/docs/reference/commands/#exit-codes). For help by what you see, go to [When something's wrong](/docs/help/problems/).

## doze itself

| Id | Exit | What it means | What to do |
|---|---|---|---|
| DZ0001 | 1 | This isn't available on your system | Use a Mac or Linux |
| DZ0002 | 1 | A mistake in doze | [Report it](/docs/help/report-a-problem/): `doze bug` |
| DZ0003 | 1 | The report couldn't be written | Free some space, and check that you can write to `~/.doze` |

## The command line

| Id | Exit | What it means | What to do |
|---|---|---|---|
| DZ0101 | 2 | A command or a flag doze doesn't know, or one that's missing | Look at the nearest match it shows, or `doze help` and the command |
| DZ0102 | 2 | `--json` and `-q` together: one prints, the other doesn't | Use one |
| DZ0103 | 2 | This command has no JSON | Leave `--json` out. The `doze containers` commands take `-o json` |
| DZ0104 | 2 | Two flags, or a flag and a name, that don't go together, such as `logs -f --run` | Drop one |
| DZ0105 | 2 | A command that has another name now | Type the one it shows |
| DZ0106 | 2 | The container engine was installed in another way, so this one can't change it | Update it the way it came, for example with `apt`, or uninstall that one first |
| DZ0107 | 2 | A command that doze no longer has. You write the block in `doze.hcl` yourself | Copy it from the page it names, one of the [recipes](/recipes/) |

## The registry

Where modules come from.

| Id | Exit | What it means | What to do |
|---|---|---|---|
| DZ0201 | 10 | The registry can't be reached | Check your network and proxy, then `doze doctor`. What you have already runs [without it](/docs/guides/offline/) |
| DZ0202 | 1 | The answer isn't signed by doze's key. Nothing was used | Don't work around it. Another network may help; if it stays, report it |
| DZ0203 | 4 | No module has that name | Look at the nearest match it shows. For anything that comes as an image, write a [`container`](/docs/reference/doze-hcl/#container) |
| DZ0204 | 1 | A file from the registry can't be read | Report it with `doze bug` |
| DZ0205 | 1 | A module couldn't be upgraded. The lines above say which and why | Do what those lines say, then again |
| DZ0206 | 1 | `modules upgrade --check` found upgrades. That's the answer, not a fault | `doze modules upgrade` when you want them |

## Your files

| Id | Exit | What it means | What to do |
|---|---|---|---|
| DZ0301 | 5 | A mistake in `doze.hcl`. The line and the place are shown | Correct it, then `doze lint` |
| DZ0302 | 6 | No `doze.hcl` here or in a folder above | Go to your project, use `-c`, or `doze init` |
| DZ0303 | 5 | `doze.lock` can't be read, often after a git merge | Settle the merge. Or delete the file and `doze up`: doze writes a new one with the newest releases |
| DZ0304 | 1 | `doze.hcl` can't be opened | Check its permissions |
| DZ0305 | 1 | `fmt --check` found files that aren't tidy | `doze fmt` |
| DZ0306 | 10 | A file can't be written | Check the folder's permissions and the free space |
| DZ0308 | 1 | `doze init` would have written a file that doze can't read, so it wrote nothing | Read the reason it gives. You can also write the file yourself, with blocks from the [recipes](/recipes/) |
| DZ0309 | 1 | There's a `doze.hcl` here already | Write in it what's missing: the [recipes](/recipes/) have blocks to copy. `doze init --force` replaces it |
| DZ0310 | 1 | `doze init` writes one file, and `-c` names a folder | Name the file: `-c shop/doze.hcl` |

## This computer

| Id | Exit | What it means | What to do |
|---|---|---|---|
| DZ0401 | 10 | doze can't use its own folder, or the folder you're in is gone | Go to a folder that exists; check `~/.doze` or `DOZE_HOME` |
| DZ0402 | 10 | The browser couldn't be opened | Open the address it prints |
| DZ0403 | 1 | You closed the password question. Nothing more was changed | Run it again when you're ready |
| DZ0404 | 10 | A password is needed and there's no place to ask | Run it in a terminal of your own |
| DZ0405 | 10 | A step that needed the password failed. Its own words are shown | Fix what they say, then again |
| DZ0406 | 10 | The set-up ran, and isn't in place | `doze doctor` says what's missing |
| DZ0407 | 1 | Names are turned off by `DOZE_ZONE=off` | Take that variable out of your shell |
| DZ0408 | 10 | The app isn't on this computer | [Install it](/docs/start/install/), or use the commands, such as `doze status` |
| DZ0409 | 10 | The container engine doesn't answer | `doze containers install`. On Linux, also see [below](#on-linux-your-group) |
| DZ0410 | 10 | The container engine is too old or too new for this doze | `doze containers install` |
| DZ0411 | 10 | The engine couldn't do it, for a reason in this computer: its virtual machine, the network, a registry | Read its words, then `doze containers doctor` |
| DZ0412 | 10 | `/var/run/docker.sock` belongs to another program | Quit that program, or leave the socket to it and use `doze containers shell-init` |
| DZ0413 | 1 | There's a Docker context named `doze` that doze didn't make | `docker context rm doze`, then `doze containers context` |
| DZ0414 | 10 | There's no container engine for this kind of computer or this build of doze | See [what it needs](/docs/containers/install-alone/), or give it a file with `--from` |
| DZ0415 | 10 | The engine couldn't be downloaded | Check your network, or `--from` a file you have |
| DZ0416 | 1 | The download isn't what it should be. Nothing was installed | Try again. If it stays, report it |

### On Linux: your group

Only members of the group `doze-containers` may use the engine. If you were just added, log out and in again. To add yourself:

```sh
sudo usermod -aG doze-containers $USER
```

## Checks

| Id | Exit | What it means | What to do |
|---|---|---|---|
| DZ0501 | 1 | `doze doctor` found something that needs you | Each has its fix beside it. `doze doctor --fix` does the ones that need a password |
| DZ0502 | 1 | `doze.lock` doesn't match the signed registry | Restore `doze.lock` from git, or `doze modules upgrade` and the module's name |
| DZ0503 | 11 | It was done in part, or not all of it could be checked | Read what's left, then run it again |

## Updating doze

| Id | Exit | What it means | What to do |
|---|---|---|---|
| DZ0601 | 10 | doze couldn't find out which release is the newest | Check your network, or look at the [changes page](/changelog/) |
| DZ0602 | 1 | This doze was installed by a tool that also updates it | Use the tool it names |
| DZ0603 | 1 | Homebrew failed | `brew upgrade doze`, and read what it says |

## A running project

| Id | Exit | What it means | What to do |
|---|---|---|---|
| DZ0701 | 7 | The project isn't up | `doze up` |
| DZ0702 | 4 | No service or task has that name | `doze status` or `doze task` lists them |
| DZ0703 | 1 | doze tried, and it failed or was refused. The reason is in the message | Do what it says; `doze logs` and the name shows more |
| DZ0704 | 8 | It wasn't ready in time. It may still get there | `doze logs` and the name. For something slow, `--timeout 10m` or a longer `ready_timeout` |
| DZ0705 | 9 | There's a question, and no terminal to ask in | Add `-y` if the answer is yes |
| DZ0706 | 1 | doze's background program for this project gave no answer it could use | `doze down`, then `doze up` |
| DZ0707 | 130 | You pressed Ctrl-C | Nothing |
| DZ0708 | 1 | That run's output isn't kept any more | `doze logs` and the name. Keep more with [`log_runs`](/docs/reference/doze-hcl/#defaults) |
| DZ0709 | 1 | There was nothing to do: no such address or client, or you answered no | Often a `url` is missing from the block |
| DZ0710 | the command's | The command under `doze run` ended with an error | Look at that command's own output |
| DZ0711 | 1 | A command or a client couldn't be started | Check the spelling, and that it's installed |
| DZ0712 | 1 | The container engine refused, and says why | Do what it says, for example `rm -f` for one that runs |
| DZ0713 | 4 | No container or image has that name | `doze containers ps -a`, or `doze containers images` |
| DZ0714 | 9 | Containers are awake and would be stopped | Stop them first, or `--force` |
| DZ0715 | 1 | A container still runs after its project stopped it | `doze down`, then `doze up` |
| DZ0716 | 4 | No output has that name | `doze output` lists them |

There are 63 in all. Messages of the programs you run, such as Postgres or your own code, have no id: they come from `doze logs`.

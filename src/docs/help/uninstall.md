---
title: Uninstall
lead: How to take doze off your computer completely. There's no single command for it, but the steps are short, and each says what it removes.
---

The order matters: doze has to be there to undo what it set up.

> Step 3 deletes the data of your containers, and step 6 the rest. Backups go with it. If you want to keep a database, run `doze backup --to` with a folder outside `~/.doze` first, or [copy it out](/docs/idea/data/#copy-it-out-and-back-in).

## The steps

### 1. Take every project down

In each project's folder:

```sh
doze down
```

Then quit the app: ⌘Q, or Quit in the menu bar.

### 2. Give Docker's place back

If you made doze's engine the default for your computer, or added its context:

```sh
doze containers default --undo
doze containers context --remove
```

If you put `doze containers shell-init` in your shell's start-up file, take that line out. The same for `doze completion`.

### 3. Remove the container engine

```sh
doze containers uninstall --delete-data
```

This deletes all images, containers and volumes. You type a word to confirm it. Without `--delete-data` your images and volumes stay.

### 4. Remove the set-up for names and https

This asks for your password once:

```sh
doze dns-setup --uninstall
```

This takes away the helpers, the lookups for `.doze` and for your own domains, and the trust in doze's certificate authority. If you never set names up, there's nothing to remove. Add `--dry-run` to see the script first.

### 5. Remove doze

| Installed with | Do |
|---|---|
| Homebrew | `brew uninstall doze` |
| the app | Move Doze to the Trash |
| a file you downloaded | Delete it |

If there's still a link to it, remove that too: `sudo rm /usr/local/bin/doze`. First look where it points, with `ls -l /usr/local/bin/doze`.

### 6. Delete doze's folder

It has the data of apps and modules, your backups, logs and settings:

```sh
rm -rf ~/.doze
```

If you set `DOZE_HOME`, or `home` or `data_dir` in a project, delete those folders too.

### 7. Tidy your projects

In each project's folder, `.doze/` can go. `doze.hcl` and `doze.lock` do no harm; delete them if nobody uses them.

## Check that nothing is left

After step 4, these don't exist any more on a Mac. If one does, delete it with `sudo rm`:

```text
/etc/resolver/doze
/Library/LaunchDaemons/dev.doze.netd.plist
/Library/LaunchDaemons/dev.doze.fixd.plist
/Library/PrivilegedHelperTools/dev.doze.netd
/var/log/doze-netd.log
/var/log/doze-fixd.log
```

After step 3, neither does this one, in your home folder:

```text
~/Library/LaunchAgents/dev.doze.containers.plist
```

In Keychain Access, under System, a search for "doze" should find nothing.

On Linux:

```text
/etc/systemd/system/doze-names.service
/etc/systemd/system/doze-netd.service
/etc/sysctl.d/60-doze.conf
/usr/local/libexec/doze-netd
/usr/local/share/ca-certificates/doze-local-ca.crt
/etc/pki/ca-trust/source/anchors/doze-local-ca.crt
/var/lib/doze-containers
```

What each file was for is in [Files and ports](/docs/reference/files-and-ports/).

## Only a part of it

| To | Do |
|---|---|
| Stop using names, and keep doze | `doze dns-setup --uninstall`. Projects are then at `127.0.0.1` and their ports |
| Remove one of your own domains | `doze trust --remove` in its project, then take it out of `doze.hcl` |
| Remove only the container engine | `doze containers uninstall` |
| Forget one project | In the app, Remove from doze… on its card. Every file stays |
| Delete the data of one service | `doze reset db` |
| Free some disk space | `doze containers clean` |

## If you'd tell us why

We'd like to know what didn't work: [open an issue](https://github.com/doze-dev/doze/issues/new).

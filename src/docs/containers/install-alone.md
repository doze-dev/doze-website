---
title: Use it without doze
lead: Install only the container engine, and point the docker command at it. It takes one install and one line in your shell.
---

If you have doze, skip this page: the engine is already part of it. Type `doze containers` and carry on with [Run and build](/docs/containers/run-and-build/).

## On a Mac

You need Apple silicon and macOS 26.

1. Install it with Homebrew.

   ```sh
   $ brew install doze-dev/tap/doze-containers
   ```

2. Run `dzc` once. The first run sets the engine up for you, without a password.

   ```sh
   $ dzc
   ```

3. Run something.

   ```sh
   $ dzc run -d -p 8088:80 --name web nginx:alpine
   $ open http://localhost:8088
   ```

There's nothing to start and nothing to leave running. "Set up" means macOS now knows about the engine and starts it when a program connects to it. When nothing has used it for a while, it leaves again.

Without Homebrew, this installs it under `~/.local`:

```sh
$ curl -fsSL https://doze-dev.com/install.sh | sh -s -- dzc
```

Or take `doze-containers-<version>-darwin-arm64.tar.gz` from [the releases](https://github.com/doze-dev/doze-containers/releases). Fetch it with `curl`: the programs aren't notarised by Apple, so macOS refuses to open a copy that a browser downloaded.

## On Linux

You need systemd, and x86-64 or arm64. The kernel must have cgroup v2, overlayfs, EROFS and nftables, which current distributions do.

1. Take the package for your system from [the releases](https://github.com/doze-dev/doze-containers/releases).

   | System | x86-64 | arm64 |
   |---|---|---|
   | Debian, Ubuntu | `doze-containers_<version>_amd64.deb` | `…_arm64.deb` |
   | Fedora, RHEL | `doze-containers-<version>-1.x86_64.rpm` | `….aarch64.rpm` |
   | Any other | `doze-containers-<version>-linux-x86_64.tar.gz` | `…-linux-arm64.tar.gz` |

   `SHA256SUMS`, next to them, has the checksum of each.

2. Install it.

   ```sh
   $ sudo apt install ./doze-containers_<version>_amd64.deb
   ```

   ```sh
   $ sudo dnf install ./doze-containers-<version>-1.x86_64.rpm
   ```

   From the tar file, unpack it and run its `bin/dzc install --from <the tar file>` instead. It asks for your password once.

3. Let yourself use it, then log out and in again. (`dzc install` does this step for you.)

   ```sh
   $ sudo usermod -aG doze-containers $USER
   ```

> Anyone in the `doze-containers` group can start a container that reads any file on the computer. Treat the group as you would treat root.

## The docker command

The engine answers `docker` and Compose, but doesn't include them. If you don't have them yet:

```sh
$ brew install docker docker-compose        # Mac
$ sudo apt install docker-cli               # Debian, Ubuntu
```

Then tell `docker` where the engine is. There are three ways. Pick one.

### In your shell

Best for most people. Add this line to `~/.zshrc` or `~/.bashrc`:

```sh
eval "$(dzc shell-init)"
```

It sets one variable, and every program started from that shell follows it:

```sh
$ dzc shell-init
export DOCKER_HOST='unix:///…/containers/run/docker.sock'
unset DOCKER_CONTEXT

$ docker version --format "{{.Server.Version}}"
29.0.0-doze.0.1.11
```

The `doze` in the version tells you which engine answered. For fish, use `dzc shell-init --shell fish | source`. For a `.env` file, `dzc env` prints the line without `export`, and `dzc env --host` prints only the address.

### As a Docker context

Good when you have another engine and switch between them.

```sh
$ dzc context
  ✓  added the Docker context "doze"; your current context is
     unchanged: docker --context doze …, or docker context use doze

$ docker --context doze ps
```

`dzc context` never changes the context you're using, and `dzc context --remove` takes it away. If you already have a context named `doze` that it didn't make, it leaves that alone and says so.

### For programs that look in one place only

Some editors and test libraries ignore both of those and open `/var/run/docker.sock`. This puts the engine there, and asks for your password once:

```sh
$ dzc default
```

It only does so when nothing else is using that path. If another engine is installed, even a stopped one, `dzc default` refuses and says who has it. `dzc default --undo` puts things back. Add `--dry-run` to either to see what would change.

## Check it

```sh
$ dzc doctor
  ✓  engine          answers
  ✓  virtualization  kern.hv_support is 1
  ✓  program         doze-containerd 0.1.11, files match the manifest
  ✓  address range   172.16.0.0/12 overlaps none of this machine's
                     networks
  ✓  docker          /opt/homebrew/bin/docker 29.7 → doze (this shell)
  !  default socket  /var/run/docker.sock is free
                     IDEs and test libraries look there · dzc default
  ✓  context         the Docker context "doze" points at this engine
```

After the list it does three real things: it pulls a small image, looks a name up from inside a container, and connects to a published port. `dzc doctor --quick` leaves those out and starts nothing. The `docker` line answers the most common question: which engine is this shell talking to?

## Update

**On a Mac:**

```sh
$ brew upgrade doze-containers
$ dzc install
```

The new engine takes over once no container is running, so an update never stops your work. The one before it is kept. If the new one gives you trouble, `dzc install --previous` goes back one step.

**On Linux**, install the newer package the same way as the first time.

An older engine never replaces a newer one. That matters if you have both doze and the engine: whichever is newer stays.

## Remove it

**On a Mac**, let the engine clean up after itself first, then remove the program:

```sh
$ dzc uninstall
$ brew uninstall doze-containers
```

Your images, containers and volumes stay on the disk, so installing it again finds them. To delete them too, use `dzc uninstall --delete-data`. It asks you to type the word `delete`.

After `dzc uninstall`, nothing sets the engine up again by itself, not even doze. `dzc install` does.

**On Linux**, remove the package. The data stays in `/var/lib/doze-containers` and the group stays too.

```sh
$ sudo apt remove doze-containers     # purge also deletes the data
```

On Fedora and RHEL, delete what's left by hand:

```sh
$ sudo dnf remove doze-containers
$ sudo rm -rf /var/lib/doze-containers
$ sudo groupdel doze-containers
```

`--dry-run` works with `install` and `uninstall`, and shows each step without doing it.

## Where it keeps things

| | Mac | Linux |
|---|---|---|
| Images, containers, volumes | `~/.doze/containers/data` | `/var/lib/doze-containers` |
| The socket for `docker` | `~/.doze/containers/run/docker.sock` | `/run/doze-containers/docker.sock` |
| The engine's log | `~/.doze/containers/logs/engine.log` | the journal |
| The engine itself | `~/.doze/containers/engine/` | `/usr/libexec/doze-containers` |

On a Mac the folder is called `~/.doze` even without doze, so that both use the same engine. `dzc engine logs` prints the log on both systems.

## If something goes wrong

- **`docker` says it can't connect.** Run `dzc doctor` in the same shell and read the `docker` line. Usually the shell hasn't got the `shell-init` line yet.
- **"Permission denied" on Linux.** You're not in the group, or you haven't logged in again since you were added.
- **`dzc` says no engine answers.** `dzc engine start` starts it, and `dzc engine logs` says what happened before.
- **A company network.** Pulling may need a proxy, a mirror or a certificate: [Memory, proxies and mirrors](/docs/containers/settings/).

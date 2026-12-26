---
title: Your data
lead: What a program writes stays when it sleeps, when you stop the project and when you restart your computer. Here is where it is, what can remove it, and what to look out for.
---

Sleep never touches data. `doze sleep`, `doze down`, updating doze and turning off your laptop all leave it as it was. Only a few commands delete or replace something, and each one asks first. And with one command you can [keep a copy](#keep-a-copy).

## Where it is

| What | Where |
|---|---|
| A container's data | In its volumes, kept by doze's container engine |
| Data of `kafka` and `aws` | In doze's folder for the project |
| What an `app` or `service` writes to `$DATA` | In doze's folder for the project |
| What your program writes elsewhere | Wherever it puts it. doze doesn't move it |
| Logs | In doze's folder for the project |

doze's own folder is `.doze` in your home folder. Each project has a folder in there. Nothing is written in your project's folder but `.doze/`, a small record of which tasks have run.

To use another disk, set `DOZE_HOME`, or `data_dir` in one project's file. All paths are in [Files and ports](/docs/reference/files-and-ports/).

## Containers need a volume

> What a container writes outside a volume is lost when the container is made again.

That happens when you change its block, for a new image or a new password for instance. So a database's block needs a `volume` at the place where the image keeps its files:

```hcl
container "db" {
  image = "postgres:18"
  port  = 5432

  volume "data" {
    path = "/var/lib/postgresql"
  }
}
```

The blocks in the [recipes](/recipes/) have the right path. For another image, look for "volume" or "data" on the image's own page.

Its name in the engine is made from the project, the block and the volume: `shop-db-data`. So if you rename any of the three, the container starts with a new, empty volume. The old one stays where it was. Where `doze up` can see that this would happen, it tells you which data it's starting without.

The same goes for a block that you take out of the file: its container stops, and its data stays. If you don't want the data any more, run `doze reset` on the block *before* you take it out.

To see a folder of your computer inside a container, such as a settings file, use `mount`:

```hcl
mount {
  source = "./postgres.conf"
  path   = "/etc/postgresql/postgresql.conf"
}
```

A mount is your own folder. doze never deletes anything in it.

## A folder for your own programs

An app that writes files can use `$DATA`. It's a folder of its own that stays between starts, outside your project, so nothing ends up in git by accident:

```hcl
app "notes" {
  run  = "./notes --db $DATA/notes.sqlite"
  port = 4000
}
```

## Start again with nothing

```sh
$ doze reset db
```

This stops the block and deletes its data. First it says what goes and what stays:

```text
  db: deletes container shop-db, volume shop-db-data
  db: the next wake starts it empty, and migrate runs again
Reset db? [y/N]
```

`doze reset db --dry-run` shows the same with sizes, and changes nothing.

Tasks that filled the database run again when they're next needed, because what they did is gone. So after a reset of `db`, opening your web page brings up an empty database, runs the migrations and shows the page. Test data that you load with a `manual` task, you load again yourself.

| | |
|---|---|
| **Deleted** | The container, and the volumes doze made for this block |
| **Left** | Folders you mounted, volumes something else made, and other blocks' data |
| **Refused** | If another container uses the same volume |

A script has to say `-y`, or nothing happens.

## Changing a password that's already set

This catches everybody once. The images for Postgres, MySQL and others read the user and password only on their *first* start, when the volume is empty. If you change `POSTGRES_PASSWORD` in the file later, the database keeps the old one, and your app, which got the new one, can't sign in.

doze notices, and tells you in `doze lint` and `doze up`. You have three ways out:

- Put the old value back.
- Change it inside the database too, with `alter role`.
- `doze reset db`, if the data doesn't matter.

A newer major version is similar. Postgres 18 can't read files written by 16. [Copy the data out](#copy-it-out-and-back-in) first, then change the version.

## Keep a copy

`doze backup` copies the project's data into one file. Do it before you try something you may regret, such as a migration you aren't sure of:

```sh
$ doze backup
notes and db sleep while the data is copied, and wake after.
copying db (47 MB)…
copying notes (12 KB)…
✓ db and notes copied to
  ~/.doze/backups/shop/2026-12-26-153827.tar (8.3 MB)
  awake again after 2.2s: db and notes
  it may hold passwords and people's data: only you can read it
  put it back: doze restore
```

With a name, as in `doze backup db`, only that block's data goes in.

| In the file | Not in it |
|---|---|
| The volumes of your containers, those with a name in `doze.hcl` | What a container writes anywhere else |
| What apps and services keep in `$DATA` | Folders you mounted, and your project's own folder |
| The data of `kafka` and `aws` | Logs |
| Which tasks had run, so that a migration isn't run twice | |

If there's something in the project that it can't take, it says so.

> Data can't be copied while a program is writing it. So the blocks you copy go to sleep, together with everything awake that uses them. What was awake wakes again by itself. For a small database that's a few seconds.

Your programs lose their connections for that time, as when a database restarts. If you press Ctrl-C, everything wakes again and no file is kept.

### Put it back

```sh
$ doze restore
from ~/.doze/backups/shop/2026-12-26-153827.tar, taken 23s ago
db: 47 MB in place of the 47 MB it has now
what is there now is kept: doze restore --undo brings it back
Replace the data of db? [y/N]
```

It takes the newest backup of the project. For another one, look in `doze backup --list` and give its path with `--from`. With a name, it puts back only that block.

What you have now is copied first. If the restore was a mistake, `doze restore --undo` brings it back. Only the last one is kept for this, so undo before you restore again.

**If a restore is cut short**, because the power went or you closed the terminal, you don't end up with half of each. Until all the new data is in place, the old data counts. The next time doze runs for this project it puts the old data back, and nothing starts on it before that's done.

### The files

They're in `~/.doze/backups`, in a folder with the project's name. `--to` puts one elsewhere, such as on another disk. doze never deletes a backup, so throw away the ones you don't need.

A backup is an ordinary `.tar` with a short text in it that says what's what, so you can open one without doze.

> The files aren't encrypted. Your own computer keeps them for you alone, but if you copy one elsewhere, treat it like the database itself.

### On another computer

Copy the file there, and in the project's folder run `doze restore --from` with its path. The blocks need the same names there. One that isn't in that `doze.hcl` is left out, and doze says so.

## Copy it out, and back in

A backup holds the database's files as they are, and only the same major version can read those. If you made it with `postgres:17` and `doze.hcl` now says `postgres:18`, `doze restore` refuses and says what to do.

To move to another major version, or to a database that doze doesn't run, use the database's own tools. They write the data as text or in a form of their own, and they can use the address as it is, asleep or not:

```sh
$ pg_dump postgres://app:app@db.shop.doze:5432/app > shop.sql
$ psql postgres://app:app@db.shop.doze:5432/app < shop.sql
```

If you don't have them installed, use the ones inside the container. Its name in the engine is the project's and the block's:

```sh
$ doze containers exec shop-db pg_dump -U app app > shop.sql
```

[Databases](/docs/guides/databases/#to-another-major-version) has this for each kind, and the steps for a new version.

## Moving a project's folder

A container's data follows the project's name, so it's still there after you move the folder, if `stack` is written in the file.

Everything else follows the folder's place: what is in `$DATA`, the data of `kafka` and `aws`, and the logs. Move or rename the folder, and those start empty. The old ones aren't deleted: `doze up` says where they are, and `doze doctor` lists data that no project uses.

If a project has data like that, set its place yourself, so that it doesn't depend on the folder:

```hcl
data_dir = "/Users/you/shop-data"
```

Two folders with the same `stack` name can't both have a container called `db`, since that would be the same one. doze refuses the second and says which folder has it.

## Data several projects use

With `shared = true`, a container and its data belong to all the projects that name it, and no single project can delete them. `doze backup` copies them too, and [sleeps them for everybody](/docs/idea/sharing/#copy-what-you-share) meanwhile. See [Sharing between projects](/docs/idea/sharing/).

## What takes space

```sh
$ doze containers disk
$ doze containers clean --dry-run
```

The first shows what images, containers and volumes take. The second shows what could go. Cleaning removes images nothing uses; volumes go only with `--volumes`, after you type a word to confirm, and never those of a doze project. In the app it's under Containers. More in [Files and disk](/docs/containers/files-and-disk/).

Backups aren't in that list. They stay in `~/.doze/backups` until you delete them.

Logs look after themselves. doze keeps the last five runs of each program, up to 10 MB, and [`defaults`](/docs/reference/doze-hcl/) can change both.

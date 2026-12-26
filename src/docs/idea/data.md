---
title: Your data
lead: What a program writes stays when it sleeps, when you stop the project and when you restart your computer. Here is where it is, what can remove it, and what to look out for.
---

Sleep never touches data. `doze sleep`, `doze down`, updating doze and turning off your laptop all leave it as it was. Only a few commands delete something, and each one asks first.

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

`doze add` writes the right path for the images it knows. For another image, look for "volume" or "data" on the image's own page.

Its name in the engine is made from the project, the block and the volume: `shop-db-data`. So if you rename any of the three, the container starts with a new, empty volume. The old one stays where it was. Where `doze up` can see that this would happen, it tells you which data it's starting without.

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

A newer major version is similar. Postgres 18 can't read files written by 16. Save the data first, as below, then change the version.

## Copy it out, and back in

doze has no backup command of its own. The database's own tools do it well, and they can use the address as it is, asleep or not:

```sh
$ pg_dump postgres://app:app@db.shop.doze:5432/app > shop.sql
$ psql postgres://app:app@db.shop.doze:5432/app < shop.sql
```

If you don't have them installed, use the ones inside the container. Its name in the engine is the project's and the block's:

```sh
$ doze containers exec shop-db pg_dump -U app app > shop.sql
```

[Databases](/docs/guides/databases/) has this for each kind.

## Moving a project's folder

A container's data follows the project's name, so it's still there after you move the folder, if `stack` is written in the file.

Everything else follows the folder's place: what is in `$DATA`, the data of `kafka` and `aws`, and the logs. Move or rename the folder, and those start empty. The old ones aren't deleted, and `doze doctor` lists data that no project uses.

If a project has data like that, set its place yourself, so that it doesn't depend on the folder:

```hcl
data_dir = "/Users/you/shop-data"
```

Two folders with the same `stack` name can't both have a container called `db`, since that would be the same one. doze refuses the second and says which folder has it.

## Data several projects use

With `shared = true`, a container and its data belong to all the projects that name it, and no single project can delete them. See [Sharing between projects](/docs/idea/sharing/).

## What takes space

```sh
$ doze containers disk
$ doze containers clean --dry-run
```

The first shows what images, containers and volumes take. The second shows what could go. Cleaning removes images nothing uses; volumes go only with `--volumes`, after you type a word to confirm. In the app it's under Containers. More in [Files and disk](/docs/containers/files-and-disk/).

Logs look after themselves. doze keeps the last five runs of each program, up to 10 MB, and [`defaults`](/docs/reference/doze-hcl/) can change both.

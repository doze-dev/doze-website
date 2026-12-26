---
title: Sharing between projects
lead: Five projects don’t need five Postgres servers. Mark a container as shared, and every project that asks for it gets the same one.
---

Each project normally has its own of everything. That's the safe default: what you do in one can't disturb another. But if you work on several projects that all use Postgres 18, one server can do the work for all of them, with less memory and one wake instead of five.

## Share a container

Add one line to the block, in each project:

```hcl
container "db" {
  image  = "postgres:18"
  shared = true
  port   = 5432
  ready  = exec("pg_isready -h 127.0.0.1 -U postgres")
  url    = "postgres://postgres:postgres@$HOST:$PORT/shop"

  env = {
    POSTGRES_PASSWORD = "postgres"
  }

  volume "data" {
    path = "/var/lib/postgresql"
  }
}
```

There's no owner and no order. Whichever project needs it first starts it, and it falls asleep when none of them is using it.

```text
 shop ── db.shop.doze ──┐
                        ├──▶ postgres-18, one container
 blog ── db.blog.doze ──┘       database "shop"
                                database "blog"
```

Each project keeps calling it by its own name. `db.shop.doze` and `db.blog.doze` lead to the same server. It has a name of its own as well, `postgres-18.shared.doze`, for a database tool that you want to see everything with.

## Which one do I get?

It goes by name. The name comes from the image: `postgres:18` becomes `postgres-18`. Two projects that both share `postgres:18` meet there without arranging anything. One with `postgres:16` gets another server.

To have a separate one for a few projects, name it:

```hcl
shared_name = "work-postgres"
```

## What's inside is shared too

> It's one server. Everything in it can be seen and changed by every project that uses it.

doze shares the container, and doesn't look at what's in it. Keep the projects apart inside, with whatever the program offers:

| | How to stay apart |
|---|---|
| Postgres, MySQL, MariaDB | A database for each project |
| Valkey, Redis | A database number for each: `redis://$HOST:$PORT/1`. `FLUSHALL` still empties all of them |
| Search engines and others | A prefix on names |

That's why `url` is the one setting that may differ between projects: it says *which* database.

The image makes only one database at its first start, and that can't be right for everybody. So let each project make its own, with a task that can run twice without harm:

```hcl
task "database" {
  run = "sh scripts/make-database.sh"
  env = {
    HOST_PORT = container.db.address
  }
}
```

```sh
#!/bin/sh
admin="postgres://postgres:postgres@$HOST_PORT/postgres"
exists="select 1 from pg_database where datname = 'shop'"
psql "$admin" -tAc "$exists" | grep -q 1 ||
  psql "$admin" -c "create database shop"
```

Then put `after = [task.database]` on your migration. Users belong to the whole server, so give them names that say whose they are, such as `shop_api`.

[The example shop](/docs/start/the-example-shop/) and its neighbour do exactly this.

## The settings have to agree

One container can only be started one way. So all projects must write the same image, port, variables, volume and so on. If yours are different, `doze up` names what differs and asks:

```text
market uses the shared container "postgres-18" with other
settings: POSTGRES_PASSWORD differs
```

You can:

- **Make yours the same.**
- **Take another name**, with `shared_name`.
- **Change it for everybody**, by answering yes, or with `doze up --change-shared` in a script. The others have to change their files too, or they'll be asked the next time.

If yours is the only project using it, there's nobody to ask, and a change just happens.

A shared block also can't read other blocks of the project, or use `after`, `count`, `for_each` or `enabled`: those only mean something inside one project. A folder it mounts needs its whole path.

## Who may stop it

One project can't stop, reset or switch off what others may be using:

```sh
$ doze sleep db
error[DZ0703]: db is the shared container postgres-18, which
other projects may use too: nothing was done
  fix: doze containers sleep postgres-18
```

`doze down` leaves it alone too. To act on it for everybody, use its own name:

| | |
|---|---|
| `doze containers sleep postgres-18` | Put it to sleep. A connection wakes it |
| `doze containers off postgres-18` | Stop it until `doze containers on postgres-18` |
| `doze containers reset postgres-18` | Delete its data, for every project |
| `doze containers rm postgres-18` | Remove it |

Those that would cut a project off, or delete something, say which projects are affected and ask.

After a reset, every project's tasks that filled it run again. Until the programs that used the old data have stopped, new connections wait a little, so that nothing carries on with half of the old world.

## Copy what you share

`doze backup db` works for a shared container too. The server sleeps while it's copied, for everybody, and doze names the projects whose connections end for that time.

`doze restore` replaces all of its data, so also the databases of the other projects. It names those projects before it asks. A script has to say `doze restore -y --shared`. Afterwards every project's tasks run again.

To put back only your own database, use [a dump](/docs/guides/databases/#as-a-dump).

## See who uses it

`doze status` says *shared as postgres-18* beside the block, and how many connections it has from all projects. `doze why db` says who is holding it awake. In the app it has a page of its own under Containers.

## Going back to your own

Take `shared` out, and the project gets a container of its own at the next `doze up`. It's a different container with different data, so doze tells you before it does anything:

```text
db moves to a container of this project's own, and finds
there what that has: nothing the first time. What it holds
now is kept, in the shared container postgres-18.
Go on? [y/N]
```

Nothing is copied and nothing is deleted. To take the data with you, run `doze backup db` before you change the file, and `doze restore db` after the next `doze up`. That brings everything in the server, the other projects' databases too. For your own alone, use [a dump](/docs/guides/databases/#as-a-dump). The same happens the other way round, when you start to share.

## When not to share

- **You're trying something that could break the data.** Use one of your own.
- **The projects need different versions or extensions.** Then they need different servers.
- **You're testing.** Tests want an empty database that nobody else touches. See [Tests and CI](/docs/guides/tests-and-ci/).

Only containers can be shared this way. The `kafka` and `aws` modules are light enough for each project to have its own.

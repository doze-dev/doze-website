---
title: Databases
lead: A block to copy for each database, and what you need to know after that. When the password is read, where the data stays, how to have several in one, and how to take a copy.
---

A database is a `container`: doze runs the database's own image. You can have the block written for you:

```sh
$ doze add postgres
→ container "db"
  container "db" {
    image = "postgres:18"
    port  = 5432
    ready = exec("pg_isready -h 127.0.0.1 -U app")
    url   = "postgres://app:app@$HOST:$PORT/app?sslmode=disable"
    …
  }

  use it from an app:  DATABASE_URL = container.db.url

✓ added to doze.hcl — doze lint · doze up
```

The last line is all your code needs. Put it in the app's `env`, and the app gets the address, and the database is ready before the app starts.

`doze add` knows `postgres`, `mysql`, `mariadb`, `mongo` and `clickhouse`. For a second one give it a name, and doze finds a free port: `doze add postgres orders`. `--version 17` picks another tag, and `--dry-run` only shows the block.

## Postgres

```hcl
container "db" {
  image = "postgres:18"
  port  = 5432
  ready = exec("pg_isready -h 127.0.0.1 -U app")
  url   = "postgres://app:app@$HOST:$PORT/app?sslmode=disable"

  env = {
    POSTGRES_USER     = "app"
    POSTGRES_PASSWORD = "app"
    POSTGRES_DB       = "app"
  }

  volume "data" {
    path = "/var/lib/postgresql"
  }
}

app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    DATABASE_URL = container.db.url
  }
}
```

What each line is for:

| Line | Why |
|---|---|
| `ready` | The image starts a small server first, to set itself up. Asking over `127.0.0.1` waits for the real one. |
| `url` | How your code reaches it. doze fills in `$HOST` and `$PORT`. `container.db.url` is this value. |
| `env` | The first user, password and database. They're [read once](#the-user-and-password-are-read-once). |
| `volume` | Where the data stays when the container goes. |

> **Up to Postgres 17 the data is in another folder.** With `postgres:17` or older, the volume's path is `/var/lib/postgresql/data`. With the wrong path the database works, and your data isn't where you think it is. `doze add postgres --version 17` writes the right one.

For extensions, use an image that has them. The block stays the same:

| Image | Has |
|---|---|
| `pgvector/pgvector:pg18` | vectors |
| `postgis/postgis:18-3.6` | maps and places |
| `timescale/timescaledb:latest-pg17` | time series |

Then run `CREATE EXTENSION vector;` in a [migration](/docs/guides/migrations-and-seeds/).

## MySQL

```hcl
container "sql" {
  image = "mysql:8.4"
  port  = 3306
  ready = exec("mysqladmin ping -h 127.0.0.1 -uapp -papp --silent")
  url   = "mysql://app:app@$HOST:$PORT/app"

  env = {
    MYSQL_USER          = "app"
    MYSQL_PASSWORD      = "app"
    MYSQL_DATABASE      = "app"
    MYSQL_ROOT_PASSWORD = "app"
  }

  volume "data" {
    path = "/var/lib/mysql"
  }
}
```

From version 8, MySQL checks a password in a way that needs TLS the first time after each start. Some drivers don't use TLS unless told, and are refused. The `ready` line above signs in once at each start, which settles it for the user `app`. If you still see `caching_sha2_password` or “public key retrieval” in an error:

- with **Bun before 1.5**, add `?sslmode=require` to the `url`
- with **another user** and `mysql2` or `mariadb` for Node, add `?allowPublicKeyRetrieval=true`

## MariaDB

```hcl
container "sql" {
  image = "mariadb:11.8"
  port  = 3306
  ready = tcp()
  url   = "mysql://app:app@$HOST:$PORT/app"

  env = {
    MARIADB_USER          = "app"
    MARIADB_PASSWORD      = "app"
    MARIADB_DATABASE      = "app"
    MARIADB_ROOT_PASSWORD = "app"
  }

  volume "data" {
    path = "/var/lib/mysql"
  }
}
```

It speaks MySQL's protocol, so the address starts with `mysql://`.

## MongoDB

```hcl
container "mongo" {
  image = "mongo:8.0"
  port  = 27017
  ready = tcp()
  url   = "mongodb://$HOST:$PORT"

  volume "data" {
    path = "/data/db"
  }
}
```

This has no login, which is fine for a database only your computer can reach. With one:

```hcl
container "mongo" {
  image = "mongo:8.0"
  port  = 27017
  ready = tcp()
  url   = "mongodb://app:app@$HOST:$PORT/shop?authSource=admin"

  env = {
    MONGO_INITDB_ROOT_USERNAME = "app"
    MONGO_INITDB_ROOT_PASSWORD = "app"
  }

  volume "data" {
    path = "/data/db"
  }
}
```

**Transactions and change streams need a replica set**, and so do tools built on them, such as Prisma. One server can be a set of its own. The `ready` check makes the set the first time it runs:

```hcl
container "mongo" {
  image   = "mongo:8.0"
  port    = 27017
  command = ["--replSet", "rs0", "--bind_ip_all"]
  url     = "mongodb://$HOST:$PORT/shop?directConnection=true"

  ready = exec(<<-EOT
    mongosh --quiet --eval '
      try { rs.status() } catch (e) { rs.initiate({
        _id: "rs0", members: [{ _id: 0, host: "localhost:27017" }]
      }) }
      if (!db.hello().isWritablePrimary) quit(1)'
  EOT
  )

  volume "data" {
    path = "/data/db"
  }
}
```

`directConnection=true` keeps the driver on the address you gave it. Without it the driver asks the set for its members, hears `localhost:27017`, and goes there.

## SQL Server

`doze add` has no block for SQL Server, so copy this one:

```hcl
container "mssql" {
  image         = "mcr.microsoft.com/mssql/server:2022-latest"
  platform      = "linux/amd64"
  port          = 1433
  ready_timeout = "3m"
  url           = "sqlserver://sa:Shop-dev-1@$HOST:$PORT"

  ready = exec(<<-EOT
    /opt/mssql-tools18/bin/sqlcmd -C -S 127.0.0.1 -U sa \
      -P "$MSSQL_SA_PASSWORD" -Q "select 1"
  EOT
  )

  env = {
    ACCEPT_EULA       = "Y"
    MSSQL_SA_PASSWORD = "Shop-dev-1"
  }

  volume "data" {
    path = "/var/opt/mssql"
  }
}
```

- `ACCEPT_EULA = "Y"` says you accept Microsoft's licence for it.
- The password needs eight characters of three kinds, or the server stops right after it starts. `doze logs mssql` says so.
- Microsoft publishes the image for Intel and AMD only. On a Mac doze runs it through Rosetta, so its first start is slow.
- It wants 2 GB of memory. If it's stopped for lack of it, [raise the containers' memory](/docs/containers/settings/).
- For .NET, build the connection string from the parts: `"Server=${container.mssql.host},${container.mssql.port};User Id=sa;Password=Shop-dev-1;TrustServerCertificate=True"`.

## ClickHouse

```hcl
container "clickhouse" {
  image = "clickhouse/clickhouse-server:26.8"
  port  = 8123
  ready = http("/ping")
  url   = "http://app:app@$HOST:$PORT/app"

  env = {
    CLICKHOUSE_USER     = "app"
    CLICKHOUSE_PASSWORD = "app"
    CLICKHOUSE_DB       = "app"
  }

  port "native" {
    port = 9000
    url  = "clickhouse://app:app@$HOST:$PORT/app"
  }

  volume "data" {
    path = "/var/lib/clickhouse"
  }
}
```

8123 is its http port, and `container.clickhouse.url` leads there. Some drivers speak ClickHouse's own protocol, on 9000. Give those `container.clickhouse.ports.native.url`. If you only need one of the two, leave the other out.

## Any other database

`doze add <image> <name> --port <n>` writes a start: `doze add couchdb:3 couch --port 5984`. Then look at the image's page for three things:

1. **The folder it keeps data in.** Add a `volume` there. Without one the data goes when the container is made again.
2. **The variables for its first user.** Put them in `env`.
3. **A command that says it's up.** Put it in `ready = exec("…")`; it runs inside the container. Without `ready`, doze waits for the port.

**SQLite** needs no block. It's a file. `$DATA` is a folder that doze keeps for each app, outside your project: `run = "DB_FILE=$DATA/shop.db npm run dev"`.

## Connect to it

```sh
$ doze connect db
→ the container's own psql on db · psql is not installed here
```

`doze connect` opens the database's own client, signed in. It uses yours if you have one, and otherwise the one inside the container. It works for Postgres, MySQL, MariaDB, MongoDB, and Redis or Valkey.

For a desktop program, `doze url db` prints the whole address. The host is `db.shop.doze` and the port is the usual one. The first connection wakes the database, and **an open window keeps it awake**.

A database isn't on `localhost`, so that two projects can both use 5432. If a program insists on `localhost:5432`, add `host_port = 5432` to the block.

## The user and password are read once

This catches almost everybody, with or without doze. A database image reads its user, password and database name **only while its volume is empty**, the first time it starts. After that they're inside the database, and the variables do nothing.

So if you change `POSTGRES_PASSWORD` in a project you've already run, your app gets the new password and the database still has the old one. doze notices, and `doze lint` and `doze up` say it:

```text
container "db": POSTGRES_PASSWORD has changed, but postgres
reads it only on its first start, and its volume already holds
data: put the old value back, make the same change inside
postgres, or run `doze reset db`, which deletes the data
```

Those are the three ways out:

- **Put the old value back.**
- **Make the change inside too**: `doze connect db`, then `ALTER USER app PASSWORD 'new';`
- **Start again** with `doze reset db`, when the data is only test data.

If the password has characters such as `@` or `/` in it, wrap it where the `url` is made:

```hcl
variable "db_password" {
  type      = string
  default   = "p@ss/word"
  sensitive = true
}

container "db" {
  image = "postgres:18"
  port  = 5432
  ready = exec("pg_isready -h 127.0.0.1 -U app")
  url   = "postgres://app:${urlencode(var.db_password)}@$HOST:$PORT/app"

  env = {
    POSTGRES_USER     = "app"
    POSTGRES_PASSWORD = var.db_password
  }

  volume "data" {
    path = "/var/lib/postgresql"
  }
}
```

## Your data stays

Sleeping, `doze restart`, `doze down` and restarting your computer all keep it. Two things don't:

- **`doze reset db`** deletes it, on purpose. It asks first, and `doze reset --dry-run db` lists what would go and what would stay. Migrations run again afterwards by themselves.
- **Renaming the block or its volume** points it at a new, empty one. The old data isn't deleted: put the old name back and it's there again.

Where the data is and how it's named: [Your data](/docs/idea/data/).

## Several databases in one server

You can have a container for each. Two Postgres containers don't fight over a port, because each has its own name, and each sleeps by itself. That's the simplest, and it keeps them apart.

For several databases in one server, give Postgres, MySQL or MariaDB a folder of scripts to run at its first start:

```hcl
container "db" {
  image = "postgres:18"
  port  = 5432
  ready = exec("pg_isready -h 127.0.0.1 -U app")
  url   = "postgres://app:app@$HOST:$PORT/app?sslmode=disable"

  env = {
    POSTGRES_USER     = "app"
    POSTGRES_PASSWORD = "app"
  }

  volume "data" {
    path = "/var/lib/postgresql"
  }

  mount {
    source    = "./db/first-start"
    path      = "/docker-entrypoint-initdb.d"
    read_only = true
  }
}

app "orders" {
  run  = "npm run dev"
  port = 3001

  env = {
    DATABASE_URL = "postgres://orders:pw@${container.db.address}/orders"
  }
}
```

```sql
-- db/first-start/10-orders.sql
CREATE ROLE orders LOGIN PASSWORD 'pw';
CREATE DATABASE orders OWNER orders;
```

`container.db.address` is the host and port alone, so each app can sign in as its own user.

These scripts run once, like the password. If you add one later, run it yourself: `doze connect db < db/first-start/20-stock.sql`. When the list will keep growing, use a [task](/docs/guides/migrations-and-seeds/#more-than-one-database-in-a-server) instead, which runs again when its file changes.

## One server for several projects

If you work on several projects that all want Postgres, they can share one container:

```hcl
container "db" {
  image  = "postgres:18"
  shared = true
  port   = 5432
  ready  = exec("pg_isready -h 127.0.0.1 -U postgres")
  url    = "postgres://shop:shop@$HOST:$PORT/shop?sslmode=disable"

  env = {
    POSTGRES_PASSWORD = "postgres"
  }

  volume "data" {
    path = "/var/lib/postgresql"
  }
}
```

Every project writes the same block, all but the `url`. Each one makes its own database and user inside, with a task. How that works, and what one project can't do to a shared container, is in [Sharing between projects](/docs/idea/sharing/).

## Take a copy of the data

```sh
doze backup db
doze restore db
```

The first copies the database into a file, whatever kind it is. The second puts it back, and keeps what was there in case you want to undo it. The database sleeps for the moment it takes. [Your data](/docs/idea/data/#keep-a-copy) has the rest: what's in the file, where it is, and how to take it to another computer.

### As a dump

Each database can also write its data out in a form of its own. You need that to move to [another major version](#to-another-major-version), to load data into a database elsewhere, or to have test data as a file in git. The program for it is already in the container. The container's name is the project's name, a dash and the block's name: `shop-db` for the block `db` in `shop`.

| | Copy out | Put back |
|---|---|---|
| Postgres | `doze containers exec shop-db pg_dump -U app app > shop.sql` | `doze connect db < shop.sql` |
| MySQL | `doze containers exec shop-sql mysqldump -uapp -papp --no-tablespaces app > shop.sql` | `doze connect sql < shop.sql` |
| MariaDB | `doze containers exec shop-sql mariadb-dump -uapp -papp app > shop.sql` | `doze connect sql < shop.sql` |
| MongoDB | `doze containers exec shop-mongo mongodump --archive > shop.archive` | `doze containers exec -i shop-mongo mongorestore --drop --archive < shop.archive` |

The project has to be up. A sleeping database is woken for it. To put a Postgres or MySQL copy back over existing tables, empty the database first with `doze reset db`.

A shared container is called `shared.` and its name: `shared.postgres-18`.

### To another major version

A Postgres 18 can't read the files of a 17, so `doze restore` refuses to put a 17's backup under an 18. A dump works:

1. `doze backup db`, so that there's a way back.
2. `doze containers exec shop-db pg_dump -U app app > shop.sql`
3. Change `image` in `doze.hcl`. From Postgres 17 to 18, the volume's `path` changes too, from `/var/lib/postgresql/data` to `/var/lib/postgresql`.
4. `doze reset db`, then `doze up db`
5. `doze connect db < shop.sql`

If it goes wrong: `doze down`, put the old `image` and `path` back, `doze restore db`, `doze up`.

## When it won't start

| You see | Usually |
|---|---|
| `password authentication failed` | the password changed after the first start: [see above](#the-user-and-password-are-read-once) |
| `database "shop" does not exist` | `POSTGRES_DB` was added after the first start; make the database with `doze connect db` |
| `database files are incompatible with server` | the image's major version changed; take the old image back, copy the data out, then change it |
| nothing for a long time, the first time | the image is being downloaded |

`doze logs db` shows what the database said, also after it stopped.

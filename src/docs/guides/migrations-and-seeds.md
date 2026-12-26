---
title: Migrations and test data
lead: Have the tables made before the app starts, run again only when a migration changes, and fill the database with test data when you ask for it.
---

A `task` is a command that runs to its end. Put your migration tool in one, and let the app wait for it:

```hcl
app "api" {
  run   = "npm run dev"
  port  = 3000
  after = [task.migrate]

  env = {
    DATABASE_URL = container.db.url
  }
}

task "migrate" {
  run    = "npx prisma migrate deploy"
  inputs = ["prisma/schema.prisma", "prisma/migrations/**/*.sql"]

  env = {
    DATABASE_URL = container.db.url
  }
}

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
```

That's the whole arrangement. The first `doze up` starts the database, runs the migration, and starts the app:

```text
 db ready ──▶ migrate done ──▶ api starts
```

The task finds its database the way the app does. Because it reads `container.db.url`, doze also has the database ready first.

## When it runs again

A task runs when something that waits for it starts, **and** there's a reason:

| Reason | For example |
|---|---|
| it never ran | the first time, or on a colleague's computer |
| it failed last time | you fixed the migration and typed `doze up` |
| one of its `inputs` changed | you added a migration, or pulled one |
| one of its `outputs` is missing | you deleted a folder it makes |
| the data behind it is new | after `doze reset db` |

Otherwise it's skipped, and the app starts at once. So list every file that matters in `inputs`. A task with no `inputs` runs once and then not again, until the data is new or you run it yourself.

If the app has `watch`, a new migration does everything by itself: you save the file, the task runs, and the app restarts.

> Opening the database with `doze connect db` doesn't run migrations. They run for what waits for them, so `doze up api` does.

## The line for your tool

| Tool | `run` | `inputs` |
|---|---|---|
| Prisma | `npx prisma migrate deploy` | `prisma/migrations/**/*.sql` |
| Drizzle | `npx drizzle-kit migrate` | `drizzle/**/*` |
| Knex | `npx knex migrate:latest` | `migrations/*` |
| Alembic | `.venv/bin/alembic upgrade head` | `alembic/versions/*.py` |
| Django | `.venv/bin/python manage.py migrate` | `**/migrations/*.py` |
| Rails | `bin/rails db:prepare` | `db/migrate/*.rb` |
| Laravel | `php artisan migrate --force` | `database/migrations/*.php` |
| goose | `goose -dir migrations postgres "$DATABASE_URL" up` | `migrations/*.sql` |
| golang-migrate | `migrate -path migrations -database "$DATABASE_URL" up` | `migrations/*.sql` |
| dbmate | `dbmate --no-dump-schema up` | `db/migrations/*.sql` |
| sqlx | `sqlx migrate run` | `migrations/*.sql` |
| Flyway | `flyway -url=… -user=app -password=app migrate` | `sql/*.sql` |

- Use the command meant for deploying where there are two. `prisma migrate dev` may stop to ask a question, and nobody is there to answer.
- Flyway wants a JDBC address: `jdbc:postgresql://${container.db.address}/app`.
- If your app migrates the database itself when it starts, you need none of this.

## Order between tasks

Tasks can wait for other tasks. Installing comes before migrating, and migrating before filling:

```hcl
task "install" {
  run    = "npm ci"
  inputs = ["package.json", "package-lock.json"]
}

task "migrate" {
  run    = "npx knex migrate:latest"
  inputs = ["migrations/*"]
  after  = [task.install]

  env = {
    DATABASE_URL = container.db.url
  }
}

app "api" {
  run   = "npm run dev"
  port  = 3000
  after = [task.migrate]

  env = {
    DATABASE_URL = container.db.url
  }
}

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
```

If two apps use one database, let both wait for the same task. It runs once.

## Test data

Data to try things with shouldn't come back each time you delete a row. Make that task `manual`:

```hcl
task "seed" {
  run    = "npm run seed"
  manual = true
  after  = [task.migrate]

  env = {
    DATABASE_URL = container.db.url
  }
}

task "migrate" {
  run    = "npx knex migrate:latest"
  inputs = ["migrations/*"]

  env = {
    DATABASE_URL = container.db.url
  }
}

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
```

It runs only when you say so:

```sh
$ doze task seed
→ seed running…
✓ seed done
```

`doze task` alone lists the tasks and how each last went:

```sh
$ doze task
migrate        done 5m ago in 1.234s — api needs it
seed           manual — never run
```

If everybody needs the same few rows, such as the currencies or the first admin, put them in a migration. If you want test data on every fresh database, drop `manual`, list `task.seed` in the app's `after`, and write it so that it can run twice.

**From a file.** When the data is a dump, there's no need for a task: `doze connect db < fixtures.sql`. [Taking a copy](/docs/guides/databases/#take-a-copy-of-the-data) shows how to make one.

## Start over

```sh
doze reset db
doze up
doze task seed
```

`doze reset db` deletes the database's data, after asking. The next `doze up` makes the first user again, runs the migrations, because the data behind them is new, and starts the app. This is the quickest way to find out if your migrations still work from nothing.

## More than one database in a server

When a project keeps several databases in one server, or [shares the server](/docs/idea/sharing/) with other projects, let a task make them. It must be safe to run twice. With `psql` on your computer:

```hcl
container "db" {
  image = "postgres:18"
  port  = 5432
  ready = exec("pg_isready -h 127.0.0.1 -U postgres")
  url   = "postgres://postgres:pw@$HOST:$PORT/postgres?sslmode=disable"

  env = {
    POSTGRES_PASSWORD = "pw"
  }

  volume "data" {
    path = "/var/lib/postgresql"
  }
}

task "databases" {
  run    = "psql \"$ADMIN_URL\" -v ON_ERROR_STOP=1 -f db/databases.sql"
  inputs = ["db/databases.sql"]

  env = {
    ADMIN_URL = container.db.url
  }
}

task "migrate-orders" {
  run    = "npx knex migrate:latest"
  inputs = ["orders/migrations/*"]
  after  = [task.databases]

  env = {
    DATABASE_URL = "postgres://orders:pw@${container.db.address}/orders"
  }
}

app "orders" {
  run   = "npm run orders"
  port  = 3001
  after = [task.migrate-orders]

  env = {
    DATABASE_URL = "postgres://orders:pw@${container.db.address}/orders"
  }
}
```

```sql
-- db/databases.sql
SELECT $$CREATE ROLE orders LOGIN PASSWORD 'pw'$$
 WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'orders')
\gexec

SELECT 'CREATE DATABASE orders OWNER orders'
 WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'orders')
\gexec
```

`\gexec` runs what the query printed, which is nothing when the database is already there. If you don't want to need `psql`, do the same from a small script in your own language.

## When a migration fails

The app doesn't start, because what it waits for isn't done. doze says which task it was. Then:

1. `doze logs migrate` shows what the tool printed.
2. Fix the file.
3. `doze up` runs the task again, and then the app.

To run it by hand while you work on it, use `doze task migrate`. If a half-done migration left the database in a state you can't use, `doze reset db` gives you a clean one.

## A task, or setup, or on_ready?

An app can also carry its own small steps:

| | Runs | Use it for |
|---|---|---|
| `task` | when its files change, once for everybody who waits for it | migrations, installs, builds |
| `setup` on an app | once, before the app's first start; again if you change it or reset the app | one small thing only this app needs |
| `on_ready` on an app | each time the app is ready | telling something it's up |

A `setup` or `on_ready` step may take ten minutes. A task has no limit. All the arguments are in the [reference](/docs/reference/doze-hcl/#task).

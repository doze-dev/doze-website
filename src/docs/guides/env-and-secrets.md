---
title: Settings and secrets
lead: How your programs get their variables, which value wins, and where to put a password so that it stays out of git and off the screen.
---

Your code reads its settings from environment variables, as it does everywhere else. In `doze.hcl` they're in `env`:

```hcl
app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    LOG_LEVEL    = "debug"
    CURRENCY     = "EUR"
    DATABASE_URL = container.db.url
    STRIPE_KEY   = env("STRIPE_KEY", "")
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

There are three kinds of value there:

- **Written out**, for what is the same for everybody: `LOG_LEVEL`.
- **Taken from another block**, for addresses: `container.db.url`. doze fills it in, and starts the database first.
- **Taken from your computer**, for what isn't in the file: `env("STRIPE_KEY", "")`. The second value is used when there's none.

> Let doze write the addresses. A `localhost:5432` typed by hand is wrong as soon as something moves, and doze can't tell that the app needs the database.

## Where to put a secret

Put it in a file called `.env` beside `doze.hcl`, and the file's name in `.gitignore`:

```ini
# .env
STRIPE_KEY=sk_test_1234
```

`env("STRIPE_KEY", "")` in `doze.hcl` then finds it. A variable set in your shell wins over the file.

Be clear about what this does: doze **reads** `.env` for `env()`, and doesn't hand the file to your programs. Each program gets what its own block says, and no more. If you'd rather give an app the whole file, say so:

```hcl
app "api" {
  run      = "npm run dev"
  port     = 3000
  env_file = ".env"
}
```

| | `env("NAME")` | `env_file = ".env"` |
|---|---|---|
| Who gets it | the block that names it | that app, all of it |
| Can be put together with other text | yes | no |
| Read | when doze reads `doze.hcl` | each time the app starts |
| After a change | `doze up`, which starts doze again with the new values | `doze restart api` |

Many frameworks also read a `.env` file by themselves. That keeps working. Most of them let a variable that's already set win, so what `doze.hcl` says goes first.

## What wins

When a name is set in more than one place, the first of these counts:

1. `env` in the block
2. `env` in `defaults`
3. the block's `env_file`
4. the shell that doze was started from

`PORT` and `HOST` are doze's to set, and it refuses them in `env`. If your program reads another name for its port, [pass it on](/docs/guides/run-your-code/#the-one-thing-your-program-has-to-do).

To give something to every block at once:

```hcl
defaults {
  env = {
    TZ        = "UTC"
    LOG_LEVEL = "debug"
  }
}
```

About number 4: doze runs in the background and keeps the shell variables from the moment it started. An `export` you type later doesn't reach your programs. Stop doze with `doze down` and start it from the new shell, or better, put the variable in the file.

## What an env file may contain

```ini
# a comment
NAME=value
export ALSO_FINE=yes
QUOTED="with spaces  # and this is kept"
SEVERAL_LINES="first
second"
```

`$OTHER` inside a value stays as it is; nothing is filled in. If the file isn't there, the app doesn't start, and doze says what to do:

```text
env_file … does not exist; create it (often by copying .env.example),
or remove env_file from the block
```

Commit a `.env.example` with every name and no real value. It's the kindest thing you can do for the next person.

## Variables with a type

When a value is used in several places, or should be asked for by name, declare it:

```hcl
variable "payments" {
  type        = string
  default     = "fake"
  description = "fake, or stripe to use the test account"
}

variable "stripe_key" {
  type      = string
  default   = ""
  sensitive = true
}

app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    PAYMENTS   = var.payments
    STRIPE_KEY = var.stripe_key
  }
}
```

Change one for a single run, for a shell, or for good:

```sh
doze up --var payments=stripe
export DOZE_VAR_payments=stripe
```

```text
# mine.auto.doze.vars, beside doze.hcl and not in git
payments   = "stripe"
stripe_key = "sk_test_1234"
```

With `sensitive = true`, doze never prints the value: not in an error, not in the status, not in the app. A `variable` without a `default` must be given, and doze stops with a message until it is. The order is in the [reference](/docs/reference/doze-hcl/#variable).

## A database's password

A database reads its first password once and keeps it. Changing it in the file later doesn't change it in the database. [Databases](/docs/guides/databases/#the-user-and-password-are-read-once) has what to do.

For a database that only your computer reaches, `app` as user and password is fine, and it can be in git. Keep the care for keys that open something real.

## Secrets kept elsewhere

If your team keeps its secrets in a password manager, let a task fetch them into a file before the app starts. This one uses 1Password's command, `op`. `.env.team` is in git and holds references, not secrets:

```hcl
task "secrets" {
  run     = "op inject -f -i .env.team -o .env.secrets"
  inputs  = [".env.team"]
  outputs = [".env.secrets"]
}

app "api" {
  run      = "npm run dev"
  port     = 3000
  env_file = ".env.secrets"
  after    = [task.secrets]
}
```

Put `.env.secrets` in `.gitignore`. After a secret changes, fetch again with `doze task secrets` and `doze restart api`.

If your code reads AWS Secrets Manager or Parameter Store itself, it can go on doing that against [doze-cloud](/registry/doze/aws/secret/): put development values in the block, and the code needs no special case.

## See what a program really got

```sh
doze lint
```

`doze lint` warns about each `env()` that found nothing, and says where it looked. To see what arrives inside, put `env | sort &&` in front of the command for a moment, and look with `doze logs api`:

```hcl
app "api" {
  run  = "env | sort && npm run dev"
  port = 3000
}
```

A `$NAME` in `env` arrives as those very characters. Only `run` goes through a shell, so do the filling in there.

## The other way round: doze's addresses in your terminal

To run a script or a test by hand against what doze is running, take the addresses out:

```sh
eval "$(doze env)"                # into this shell
doze env --dotenv > .env.doze     # as a file
doze run --env -- npm test        # for one command
```

Each container or service with a `url` gives a variable named after its block: `db` gives `DB_URL`, `database` gives `DATABASE_URL`. If a tool wants another name, use `doze url db`: `DATABASE_URL=$(doze url db) npx prisma studio`.

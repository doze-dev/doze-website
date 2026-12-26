---
title: Tests and CI
lead: Run your tests against the real database, with data of their own, on your computer and in CI with the same file.
---

```sh
doze run --env -- npm test
```

`doze run` makes sure doze is running for this project, and runs the command. With `--env` the command gets the address of every block that has a `url`: `DB_URL` for a block called `db`, `CACHE_URL` for `cache`. The first connection wakes the database, so there's nothing to start before and nothing to stop after. The exit code is your command's own.

If your code reads another name, translate it in the script in `package.json` or your Makefile:

```sh
doze run --env -- sh -c 'DATABASE_URL=$DB_URL npm test'
```

## A database for tests

Tests empty tables. Don't let them do it in the database you work with: give them one of their own.

```hcl
stack = "shop"

container "testdb" {
  image = "postgres:18"
  port  = 5432
  ready = exec("pg_isready -h 127.0.0.1 -U test")
  url   = "postgres://test:test@$HOST:$PORT/test?sslmode=disable"

  env = {
    POSTGRES_USER     = "test"
    POSTGRES_PASSWORD = "test"
    POSTGRES_DB       = "test"
  }

  command = [
    "postgres",
    "-c", "fsync=off",
    "-c", "synchronous_commit=off",
    "-c", "full_page_writes=off",
  ]

  volume "data" {
    path = "/var/lib/postgresql"
  }
}

task "test" {
  run    = "npx prisma migrate deploy && npm test"
  manual = true

  env = {
    DATABASE_URL = container.testdb.url
  }
}
```

```sh
doze task test
```

The task has the right address, wakes the database, brings its tables up to date and runs the tests. The three settings under `command` make Postgres stop waiting for the disk. That's much quicker with many small tests, and only safe with data you can lose.

For an empty database now and then, `doze reset -y testdb`. For an empty one in each test, wrap the test in a transaction and roll it back. That's faster than any restart.

**Tests that run side by side** need a database each. Create them from the test's set-up, `CREATE DATABASE test_3 TEMPLATE test`, and take the server's address from `DATABASE_URL`.

## In CI

The same file works on a Linux machine in CI. This is GitHub Actions:

```yaml
jobs:
  test:
    runs-on: ubuntu-latest
    env:
      DOZE_ZONE: "off"
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }

      # Install doze here: https://doze-dev.com/docs/start/install/
      - run: doze containers install

      - run: doze lint && doze fmt --check
      - run: npm ci
      - run: doze task test

      - if: failure()
        run: doze status; doze logs
```

- **`DOZE_ZONE: "off"`** turns the `.doze` names off, whatever `doze.hcl` says, because a CI machine isn't set up for them. Blocks are then on `127.0.0.1`. Code that takes its addresses from `doze.hcl` notices nothing. An address you wrote out, such as `http://web.shop.doze`, doesn't work there.
- **`doze containers install`** installs the container engine. You need it once on each Linux machine, if the project has containers. It needs root, which GitHub's machines give without a password.
- **The last step** is the one you'll be glad of. The logs are there after a crash too.

With names off, two blocks can't have the same port. If your project has two databases on 5432, give one a `host_port`.

### What a script should know

| | |
|---|---|
| `-y` | says yes to questions. Without it, and with nobody to ask, a command that needs an answer stops with exit code 9 |
| `--timeout 10m` | how long to wait for one block. It's five minutes if you don't say |
| `--json` | the result as JSON, for commands that answer something |
| `doze up` | returns when everything is ready, and leaves it running |
| `doze up api` | only `api` and what it needs. In CI, name what you need: it's quicker |
| `doze down` | stops it all. On a machine that's thrown away afterwards you don't need it |

| Exit code | Meaning |
|---|---|
| 0 | done |
| 1 | it failed. For `fmt --check`: the file isn't laid out |
| 5 | `doze.hcl` is wrong |
| 8 | something wasn't ready in time |
| 9 | it needs a yes |
| 11 | some of it couldn't be done |

The full list is with the [commands](/docs/reference/commands/).

### Make it quicker

The first run downloads images and modules. The images are most of it. Use small ones, `postgres:18-alpine` in place of `postgres:18`, and start only what the tests use. `doze modules verify` checks every module against the signed registry, if you'd like CI to do that.

To hear about newer modules, `doze modules upgrade --check` ends with exit code 1 when there are some. Run it once a week, not in every build.

## Browser tests

Have the project up, and point the tests at the page:

```json
{
  "scripts": {
    "e2e": "doze up web && playwright test"
  }
}
```

```ts
// playwright.config.ts
export default {
  use: { baseURL: process.env.BASE_URL ?? "http://web.shop.doze" },
};
```

`doze up web` returns when the page and all it needs are ready, so the first test doesn't meet a half-started server. In CI, where names are off, set `BASE_URL` to `http://127.0.0.1:5173`.

## Testcontainers

Libraries that start their own containers can use doze's engine. Tell them where it is:

```sh
$ doze containers env
DOCKER_HOST=unix://…/docker.sock
```

```sh
export $(doze containers env)
go test ./...
```

If you've made doze's engine the usual one on your computer, you don't need even that. See [Use it without doze](/docs/containers/install-alone/).

Which to use? A container that a test starts is new each time and slow to begin. A block in `doze.hcl` is already there. Many teams use the block for most tests, and a fresh container for the few that need one.

## Check what your code sent

Tests often want to know what left the building:

| | |
|---|---|
| an email | [Mailpit's API or SES's kept messages](/docs/guides/email/#test-that-an-email-was-sent) |
| a file, a queue message, a table row in AWS | the AWS SDK with doze's address: [In your tests](/docs/aws/tests/) |
| a Kafka message | a consumer in the test, reading from the beginning: [Consumer groups](/docs/kafka/groups/) |

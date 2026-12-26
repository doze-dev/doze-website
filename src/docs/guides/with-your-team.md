---
title: With your team
lead: What to commit, how everybody gets the same versions, and how one person can differ without changing the file for the rest.
---

Commit `doze.hcl` and `doze.lock`. A new colleague then clones the project and types one command:

```sh
git clone git@example.com:shop.git && cd shop
doze up
```

Databases, brokers and their data folders are set up, migrations run, and the apps start.

## What goes in git

| | In git? | |
|---|---|---|
| `doze.hcl`, and any `*.doze.hcl` | yes | the project |
| `doze.lock` | yes | the exact modules and downloads |
| `.env.example` | yes | every name your apps need, with no secret |
| `.env` | no | each person's own values and keys |
| `*.override.doze.hcl` | no | one person's differences |
| `*.auto.doze.vars` | usually not | one person's values for variables |
| `.doze/` | no | task records and builds. It keeps itself out |

For your `.gitignore`:

```text
.env
*.override.doze.hcl
*.auto.doze.vars
```

## What doze doesn't install

doze fetches containers, modules and downloads. It doesn't install Node, Go, Python or the like: your code runs with what's on each person's computer. So pin those too, with `mise`, `proto`, `asdf` or `nvm`, and put a line in your README. `run = "mise exec -- npm run dev"` makes the block itself insist.

A task can check, and say it in your words:

```hcl
task "tools" {
  run = "node -e 'process.exit(parseInt(process.version.slice(1)) < 22 ? 1 : 0)'"
}

app "api" {
  run   = "npm run dev"
  port  = 3000
  after = [task.tools]
}
```

## The same versions for everybody

**Images** are as exact as you write them. `postgres:18` is the newest 18 at the time each person first fetched it. For more, write `postgres:18.1`, or add the digest: `postgres:18@sha256:…`.

**Modules** are pinned in `doze.lock`: the version and a checksum for each kind of computer. Everyone who has the file runs the same build, until somebody moves it:

```sh
doze modules                     # what is pinned, and what is newer
doze modules upgrade --dry-run   # what would change
doze modules upgrade kafka       # move it, then commit doze.lock
```

When you pull a changed lock, the next `doze up` uses it. If two branches changed `doze.lock` and git reports a conflict, take either side and run `doze up`; [Modules and the lock file](/docs/idea/modules/) explains what's in it.

**doze itself** can be asked for in the file, so that an older one says what's wrong and doesn't stumble:

```hcl
doze  = ">= 0.3.0"
stack = "shop"
```

Put the version you use there. `doze version` prints it.

## One person's differences

Somebody's port 3000 is taken by another program, or their laptop is small and they never need search. They write that in a file of their own, beside `doze.hcl`:

```text
# mine.override.doze.hcl
app "api" {
  port = 3100
}

container "search" {
  enabled = false
}
```

An override changes blocks that exist. It can set four things: `port`, `enabled`, `sleep` and `version`.

For anything else, make it a variable, with the value most people want as the default:

```hcl
variable "payments" {
  type        = string
  default     = "fake"
  description = "fake, or stripe to use the test account"
}

variable "log_level" {
  type    = string
  default = "info"
}

app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    PAYMENTS  = var.payments
    LOG_LEVEL = var.log_level
  }
}
```

```text
# mine.auto.doze.vars
log_level = "debug"
```

[Settings and secrets](/docs/guides/env-and-secrets/) has the other ways to set one.

## Different computers

One file works on a Mac and on Linux. Keep these in mind:

- **Images** come for Intel and ARM. Most have both. When one has only `linux/amd64`, say `platform = "linux/amd64"`, so that everybody runs the same one.
- **A `service` with a `download`** needs an address for each kind of computer: `mac`, `mac_intel`, `linux`, `linux_arm`. Leave one out and it doesn't start there.
- **Commands in `run`** go to `sh`. Stay with what every `sh` knows, and be careful with `sed -i` and `date`, which differ between Mac and Linux.
- **On Linux a container can't call another block yet.** Your apps can call containers, which is what most projects need. [Limits](/docs/help/limits/) has the details.

## Files that are easy to review

```sh
doze fmt          # one way to lay the file out
doze fmt --check  # exit 1 if it isn't, for CI
doze lint         # is it right? starts nothing
```

Run both in [CI](/docs/guides/tests-and-ci/), and a broken `doze.hcl` never reaches your colleagues. The file is also the best place for the odd fact that otherwise lives in somebody's head. Write a comment above the block that needs it.

## Your README, afterwards

```text
## Run it

1. Install doze: https://doze-dev.com/docs/start/install/
2. cp .env.example .env
3. doze up
4. Open http://web.shop.doze

doze task seed      fills the shop with products
doze run --env -- npm test
```

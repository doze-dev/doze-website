---
title: Several projects at once
lead: Leave all your projects up. They don't fight over ports, the ones you aren't using sleep, and one can call another.
---

Start each in its own folder, and leave them:

```sh
cd ~/code/shop && doze up
cd ~/code/market && doze up
```

Both can have a Postgres on 5432 and a website on 3000, because each project has names of its own:

```text
 shop                         market
 web.shop.doze                web.market.doze
 db.shop.doze:5432            db.market.doze:5432
```

After two quiet minutes the parts you aren't using are asleep, so a project you left yesterday costs next to nothing. Open its page and it wakes. The doze app has all of them in one window, and `http://shop.doze` lists what's in one.

`doze down` in a project's folder stops that project and no other. After your computer restarts nothing is up until you say so: run `doze up` where you want to work.

## Give each a name

The middle of the address is the project's name. It's the folder's name, unless the file says it:

```hcl
stack = "shop"

app "web" {
  run  = "npm run dev"
  port = 3000
}
```

Say it. The name is also part of what your containers and their volumes are called, so it should stay the same when somebody clones the project into another folder.

> Two folders with containers can't have one name. doze refuses the second one, because both would write to the same database.

## Call one project from another

An address in another project is an ordinary address. Write it out:

```hcl
stack = "shop"

app "web" {
  run  = "npm run dev"
  port = 3000

  env = {
    STOCK_API = "http://api.market.doze:8000"
  }
}
```

If `market` is up, a request wakes its `api`, along with what that needs. If `market` isn't up, the name isn't there, and the call fails. doze doesn't start one project for another. `container.…` and `app.…` only reach blocks in the same file.

To work on two projects as one, for a while, put the address in a [variable](/docs/guides/env-and-secrets/#variables-with-a-type), so that others can point it elsewhere.

## Share a database server

Five projects with a Postgres each means up to five servers awake. When they're the same version, one can serve them all: write `shared = true` in each project's block. Each project keeps a database of its own in it. [Sharing between projects](/docs/idea/sharing/) shows the block, and what one project can and can't do to the others.

## The same project twice

For two branches side by side, git has worktrees: a second folder with another branch checked out. Both folders have the same `doze.hcl`, and so the same name. Let the name come from outside:

```hcl
stack = env("DOZE_STACK", "shop")

app "web" {
  run  = "npm run dev"
  port = 3000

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

```sh
git worktree add ../shop-returns returns
cd ../shop-returns
echo 'DOZE_STACK=shop-returns' >> .env
doze up
```

The new folder is a project of its own: `web.shop-returns.doze`, with an empty database that the migrations fill. `.env` isn't in git, so the name stays with the folder.

Addresses you wrote out, such as `http://web.shop.doze`, still say `shop`. Take them from a block where you can, `app.web.url`. A `host_port` can be used by one of the two only.

Before you delete a worktree, run `doze reset db` and `doze down` in it, or its data stays behind.

## One repository, many parts

Everything in one repository can be one project, even with dozens of services. Nothing is lost by declaring them all: what nobody calls sleeps, and `doze up web` starts only the website and what it needs.

When the file gets long, split it. Every file that ends in `.doze.hcl` beside `doze.hcl` belongs to it:

```text
shop/
  doze.hcl              stack, defaults, databases
  orders.doze.hcl       the orders team's apps and tasks
  web.doze.hcl          the website
```

They're read as one, so a block in one can use a block in another. Make them separate projects when they're separate products, with their own data and their own people.

## Without names

If a project says `names = false`, or your computer [isn't set up for names](/docs/idea/names/#before-its-done), blocks answer on `127.0.0.1`, and there a port belongs to whoever has it first. Two such projects can't both have 5432. Give one another `port`, or `host_port` for a container. When a port is taken, doze says who has it: another project's block, or a program and its number.

Your own programs meet the same thing on `localhost`. With names on, an app with `port = 3000` also answers at `localhost:3000`, if nobody else is there. The second project's app is then reached by its name only, and `doze status` says so.

## Which one am I in?

Every command acts on the `doze.hcl` in the current folder, or the nearest one above it. To act on another without going there, name it:

```sh
doze -c ~/code/market/doze.hcl status
```

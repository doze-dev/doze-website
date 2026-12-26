---
title: Your first project
lead: From an empty folder to a page with a real database behind it, both of which go to sleep when you look away. About ten minutes.
---

You'll make a page that counts its visitors. It's small on purpose: the interesting part is what happens when nobody visits.

You need doze [installed](/docs/start/install/), and [Node](https://nodejs.org) for the page. You don't need Postgres. doze will bring it.

## 1. Write a small page

```sh
$ mkdir visits
$ cd visits
$ npm init -y
$ npm install pg
```

`pg` is Node's usual Postgres library. Now make a file called `server.mjs`:

```js
import http from "node:http";
import pg from "pg";

const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
db.on("error", (e) => console.log("database:", e.message));

await db.query(`create table if not exists visits
  (at timestamptz default now())`);

const page = async (req, res) => {
  if (req.url !== "/") return res.writeHead(404).end();
  await db.query("insert into visits default values");
  const { rows } = await db.query("select count(*) from visits");
  res.end(`Visit number ${rows[0].count}\n`);
};

const { PORT, HOST } = process.env;
http.createServer(page).listen(PORT, HOST, () => {
  console.log("ready for visitors");
});
```

There's nothing about doze in it. It reads the database's address from `DATABASE_URL`, and the port to listen on from `PORT`, as most web programs can.

## 2. Add a database

In the same folder, make a file called `doze.hcl` and put this in it:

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
```

That's a Postgres called `db`. The block says which version to run, how to tell that it's ready, the user and password it starts with, and where its data is kept. It comes from the [recipe for PostgreSQL](/recipes/postgres/); other databases, caches and queues [have one too](/recipes/).

Nothing has been downloaded or started yet. The project's name is the folder's, `visits`.

## 3. Add your page

Put this at the end of `doze.hcl`:

```hcl
app "web" {
  run  = "node server.mjs"
  port = 3000

  env = {
    DATABASE_URL = container.db.url
  }
}
```

`run` is what you'd type yourself. `container.db.url` is the address of the block above, and using it also tells doze that `web` needs `db`.

> **If you skipped the names** when you installed doze, use `http://localhost:3000` wherever this page says `http://web.visits.doze`. Nothing else is different.

Check the file. This starts nothing:

```sh
$ doze lint
✓ doze.hcl is valid: 1 app, 1 container
```

If you made a typing mistake, it shows you the line and says what to change.

## 4. Start it

```sh
$ doze up
→ db waking…
✓ db awake in 6.2s
→ web waking…
✓ web awake in 1.2s
› up — supervised in the background. …
```

The first time takes longer, because Postgres has to be downloaded and has to set up its files. Your times will differ.

The database came first, because your page needs it. You get your terminal back: doze carries on in the background.

## 5. Visit it

Open `http://web.visits.doze` in your browser, or:

```sh
$ curl http://web.visits.doze
Visit number 1
$ curl http://web.visits.doze
Visit number 2
```

The name is the block's name, then the project's, then `doze`. A web page needs no port after it.

## 6. Watch it fall asleep

```sh
$ doze status

      NAME   ENGINE        STATE    ENDPOINT
Apps
  ◐   web    app           dozing   web.visits.doze:3000
Containers
  ●   db     postgres:18   awake    db.visits.doze:5432
```

There are more columns than fit here. The last one, `NOTE`, says why each is as it is: `web` *sleeps in 1m40s*, and `db` is *held by web*.

Your page is up, but nobody is connected to it, so its time is running. It gets two minutes. The database has to stay while the page is up. Once the page is asleep, the database's own two minutes begin.

You can wait. Or say so:

```sh
$ doze sleep
✓ everything is asleep
```

Now neither program is running. They aren't paused or swapped out; the processes are gone, and so is the memory they used.

## 7. Wake it by visiting

```sh
$ curl http://web.visits.doze
Visit number 3
```

You didn't start anything. doze was still listening at the address. It held your request, saw that `web` needs `db`, started the database, waited until it answered, started your page, and passed the request on. The count carried on, because the database's files stay where they are while it sleeps.

```text
 curl ──▶ web.visits.doze       asleep
            │
            ├─ web needs db ──▶ db starts, and is ready
            ├─ web starts, and is ready
            │
 curl ◀── Visit number 3
```

That's all of doze's main idea. The rest is doing it with more parts.

## 8. Ask why

When you wonder why something is up, or when it last slept, ask:

```sh
$ doze why web
web is dozing
  sleeps in 1:52
  09:02:11 woke (a connection)
  09:02:12 ready in 1.24s
  last stop: 08:55:00 went to sleep (idle)
  no restarts
```

And to read what your page printed:

```sh
$ doze logs web
09:02:12 ready for visitors
```

Logs are kept while a program sleeps, and after it has crashed.

## 9. Stop

```sh
$ doze down
✓ doze stopped
```

After `doze down` nothing listens any more, so a visit won't wake anything. Your data stays. The next `doze up` carries on from the same count.

To start the count again, delete the database's data. doze asks first, and tells you what will go:

```sh
$ doze reset db
```

## If something goes wrong

| You see | What to do |
|---|---|
| `web` didn't become ready | `doze logs web`. Most often it's an error of the program's own, such as `pg` not being installed |
| The browser can't find `web.visits.doze` | The [one-time set-up](/docs/idea/names/#the-one-time-set-up) hasn't been done. Run `doze doctor --fix`, or go without names |
| `127.0.0.1:3000 is held by …` | Another program has that port, and you're going without names. Stop it, or change `port` in the block `web` |
| The container engine isn't there | On a Mac, open the app once. Without the app, or on Linux: `doze containers install` |

More under [When something's wrong](/docs/help/problems/).

## Next

- Try it on [a project you have](/docs/start/your-own-project/).
- See what else you can put beside your code: [the recipes](/recipes/).
- Open the same project [in the app](/docs/start/the-app/).
- Read [why it sleeps and what wakes it](/docs/idea/sleep/).

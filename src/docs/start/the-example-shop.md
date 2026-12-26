---
title: The example shop
lead: A whole online grocer that runs on your laptop, with seven services, three languages, Postgres, Kafka and AWS. Start it, buy something, and watch the order travel.
---

The best way to see what doze is for is a project of a real size. Market is one: a shop that promises groceries within the hour. It's in [doze-examples](https://github.com/doze-dev/doze-examples), in the folder `market`. No cloud account is involved, and no real money.

![The shop's front page, with its products](/media/shop.webp)

## What's in it

```text
 browser ─▶ storefront ─▶ gateway ─┬─▶ identity         sign-in
                                   ├─▶ catalog ─▶ S3    products
                                   ├─▶ orders           checkout
                                   ├─▶ recommendations
                                   └─▶ fulfilment       receipts

 through Kafka
   orders ──── orders.placed ─────▶ payments, notifications
   payments ── payments.settled ──▶ orders, fulfilment ─▶ SQS
   payments ── payments.failed ───▶ orders, notifications
```

| Part | What it is |
|---|---|
| `storefront` | The web shop, in React |
| `gateway` | The front door of the API |
| `identity`, `catalog`, `orders`, `payments` | Services in Go |
| `fulfilment`, `recommendations` | Services in Python |
| `notifications` | Sends the emails, in TypeScript |
| `postgres`, `redis` | Two containers. The second runs Valkey, which speaks the Redis protocol |
| `kafka` | The Kafka module, with four topics |
| `aws` | The AWS module, with two S3 buckets and an SQS queue |
| `mailpit` | Catches the emails, so you can read them |

All of it is started, connected and put in order by one [doze.hcl](https://github.com/doze-dev/doze-examples/blob/main/market/doze.hcl) of about 400 lines, a good part of it comments. It's a useful file to copy from.

## Start it

The services are source code, so you need what they're written in: Go, bun, Node, Python and uv. The repository pins the versions in a file for [proto](https://moonrepo.dev/proto), which can install them all.

```sh
$ git clone https://github.com/doze-dev/doze-examples
$ cd doze-examples
$ proto install
$ cd market
$ doze up
```

The first time takes a few minutes. It downloads two images, two modules and Mailpit, installs packages and compiles the services. After that it's seconds.

Then fill the shelves. This is a task that runs only when you ask for it:

```sh
$ doze task seed-catalog
```

Open `http://storefront.market.doze`.

> If names aren't [set up](/docs/idea/names/#the-one-time-set-up) on your computer, type `export DOZE_VAR_names=false` before `doze up`, and in every other terminal where you use `doze` on Market. That also makes the links in its emails right. The shop is then at `http://localhost:5173`, and every other address on this page is at `localhost` with its own port.

## Buy something

1. Make an account. Any address will do; no mail leaves your laptop.
2. Put a few things in the basket and check out. The card is filled in for you.
3. Watch the order's page. It goes from *placed* to *paid*, *packed* and *out for delivery*.

![An order on its way: the shop, the Kafka messages, the AWS calls and the mailbox](/media/order.webp)

In those few seconds the order went to Kafka, was charged, became a packing list in a queue, and left a receipt in a bucket and an email in your mailbox. You can look at each step:

| What | Where |
|---|---|
| The messages | In the app, open `kafka` and its topics |
| The receipt and the queue | `doze open --console aws` |
| The emails | `http://mailpit.market.doze` |
| What each service printed | `doze logs`, or `⌘L` in the app |

Now check out with the card `4000 0000 0000 0002`. It's declined, the stock goes back on the shelf, and a different email arrives.

## Leave it alone

Close the shop's page in your browser and wait. Two minutes later the storefront sleeps. With it gone nobody needs the gateway, so that sleeps two minutes after, and then the sign-in service. You can watch it on the map in the app, or with:

```sh
$ doze status -w
```

Then open the shop again. It takes a moment, and it's all back.

Some parts stay up. `orders`, `payments`, `fulfilment`, `recommendations` and `notifications` listen for Kafka messages. Nobody connects *to* such a program, so nothing would ever wake it, and the file says so with `sleep = "never"`, or by giving it no port. What they need stays up with them. [Sleeping and waking](/docs/idea/sleep/#programs-that-wait-for-work) explains why.

`doze sleep` puts everything to sleep at once, those too. Bring it all back with `doze wake`. If you only open the shop, just what the page needs wakes up. An order you place then stays at *placed*, because `payments` is still asleep.

## Things to try

**Break something.** Stop the gateway with `doze off gateway` and use the shop. Then `doze on gateway`.

**Change some code.** Edit a Go file in `services/catalog`. doze sees it, builds it again and restarts that service, together with the services that use it.

**Change the database.** Add an `.sql` file to `services/orders/migrations`. doze runs that migration and then restarts `orders`. The other migrations don't run, because their files haven't changed.

**Ask why.** `doze why catalog` tells you who is keeping `catalog` awake.

**Run a second project beside it.** The same repository has `shop`. Both use the *same* Postgres and Valkey containers, each with a database of its own. See [Sharing between projects](/docs/idea/sharing/).

## Reading its file

These parts of `doze.hcl` are worth a look when you write your own:

- **The roles in Postgres.** Each service signs in as itself and can only touch its own tables. A task makes the roles before anything else runs.
- **`build-…` tasks.** Go programs are compiled once, and again when their sources change, so waking one doesn't compile anything.
- **`inputs`** on every migration and install, so that nothing runs twice for no reason.
- **`module.aws.url`** in a service's `env`. That's all it takes for the AWS libraries to talk to your laptop.

## Stop it

```sh
$ doze down
```

Its data stays for next time. The shared Postgres and Valkey stay up too, asleep unless some project is using them, because they aren't only market's.

To remove Market for good, with its data, follow [its own page](https://github.com/doze-dev/doze-examples/blob/main/market/README.md#stop-it-or-remove-it). Do that before you delete the folder.

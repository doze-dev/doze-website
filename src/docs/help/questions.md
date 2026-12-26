---
title: Questions
lead: Short answers to what people ask before and after they try doze.
---

## Before you start

### Do I need Docker?

No. doze has its own container engine, and your images run on it. If you have Docker, both can be on one computer. The `docker` command, Compose and many tools that talk to Docker [work with doze's engine](/docs/containers/install-alone/#the-docker-command) too.

### Do I need an AWS account, or a Kafka cluster?

No. The `aws` and `kafka` modules are programs on your computer that speak the same protocols. Nothing you do with them reaches a cloud or costs anything. [What the AWS one covers](/cloud/aws/) is listed service by service.

### Do I have to change my code?

Usually one thing: your server should listen on the port in `$PORT`, which many frameworks do already. If it can't, `direct = true` leaves it as it is. Your code doesn't use a library of doze's and still runs without it.

### Does everybody on the team need doze?

No. `doze.hcl` is one file beside the others. Somebody who doesn't use it is not affected. See [With your team](/docs/guides/with-your-team/).

### Can I use it in production?

No. It's made for one person's computer: it puts things to sleep, has one of everything, and trusts whoever is at the keyboard.

### What does it cost?

The [platform page](/platform/) and the [download page](/download/) say what there is and how to get it. The source is [on GitHub](https://github.com/doze-dev/doze).

## How it behaves

### How much memory does it take?

Every project that's up has one small doze program, and what you use of the project itself. On a Mac there's also one virtual machine for all containers, which sleeps when they do. [How we measure](/how-we-measure/) has the numbers and how we got them.

### Will I notice that something was asleep?

The first request after a quiet time waits until the program has started. For most databases that's a moment; for a big Java program it's as long as it always takes to start. After that there's no difference.

### Do I lose data when something sleeps?

No, if it's on disk. Only what a program had just in memory is gone, as with any stop. [Your data](/docs/idea/data/) has the cases to know.

### Can I keep something from sleeping?

`doze pin api` for now, or `sleep = "never"` in its block for good.

### Do my projects start when I turn on my computer?

No. The app can open at login, but a project comes up when you bring it up.

### Does it work without a network?

Yes, once the images and modules you use are on your computer. See [Without a network](/docs/guides/offline/).

### Can two projects use the same database?

Yes: write `shared = true` in both. One Postgres then runs for the two, with a database for each if you like. See [Sharing between projects](/docs/idea/sharing/).

## Names and safety

### Why does it ask for my password?

Once, to make addresses such as `api.shop.doze` open on your computer, with https. [What doze puts on your computer](/docs/idea/on-your-computer/) lists everything it changes. You can see the script first with `doze doctor --fix --dry-run`.

### Can I say no to that?

Yes. Then everything is on `127.0.0.1` and a port. doze sees that the names aren't set up, so there's nothing to write in your file. [Names and addresses](/docs/idea/names/#before-its-done) says what's different.

### Can other people on my network open my project?

No. The names and the addresses exist only on your computer. An app with `direct = true` listens where it likes, so that one is up to your code.

### Does doze send anything about me?

No. It downloads modules and images, and looks once a day for a newer doze, which you can [turn off](/docs/reference/settings/#environment-variables). There are no statistics and no crash reports. `doze bug` writes a file and leaves sending it to you.

### What about passwords in doze.hcl?

A password for a database that only runs on your computer can be in the file. Real keys belong in `.env` or your shell, read with `env("NAME")`. See [Settings and secrets](/docs/guides/env-and-secrets/).

## Which parts

### What's the difference between an app, a service, a container and a module?

| Block | Use it for |
|---|---|
| `app` | Your own code |
| `container` | Anything that comes as an image: databases, caches, tools |
| `module` | Kafka or AWS, made for doze |
| `service` | A program that isn't yours and has no image |

### Can doze build an image from my Dockerfile?

Not from `doze.hcl`. Run your code as an `app`, which starts faster and needs no build. Or build the image with `docker build` on doze's engine, and name it in a `container`. See [Use it in a project](/docs/containers/run-and-build/#use-it-in-a-project).

### I have a compose file. Do I have to choose?

No. `doze init` reads it and writes a `doze.hcl`, and the compose file keeps working. See [From Docker Compose](/docs/guides/from-docker-compose/).

### Can I use only the containers, or only Kafka or AWS?

Yes, each is also a program of its own: [containers](/docs/containers/install-alone/), [Kafka](/docs/kafka/alone/), [AWS](/docs/aws/alone/).

### Will there be more modules?

The [registry](/registry/) shows what there is and what is planned. Anything with an image already works, as a `container`.

### Does it work on Windows?

Not today. See [Limits](/docs/help/limits/#windows).

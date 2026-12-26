---
title: Modules and the lock file
lead: Kafka and the AWS APIs are services made for doze. doze fetches them when a project asks, checks them, and writes down exactly which version it got.
---

Most of what a project needs comes as an image, and runs as a [`container`](/docs/containers/overview/). Two things don't, because doze has its own, much smaller version: a Kafka-compatible broker, and a program that answers the AWS APIs. These are modules.

```hcl
module kafka "events" {
  version = 4
  port    = 9092

  topic "orders" { partitions = 3 }
}

module aws "cloud" {
  port = 4566

  bucket "photos" {}
  queue "emails" {}
}
```

After `module` comes which one, then the name you give it. Inside go the things you want to exist: topics, buckets, queues, tables. They're made when the module first starts, so your code finds them there.

A module isn't a container. It's a program that runs directly on your computer, sleeps and wakes like everything else, and has a console you can open:

```sh
$ doze open --console cloud
```

## What a module can do

Each has a page in the [registry](/registry/) with every block and every setting: [doze/aws](/registry/doze/aws/) and [doze/kafka](/registry/doze/kafka/). The same is there offline, for the version your project has:

```sh
$ doze modules docs kafka
```

To learn how to use them, start with [Kafka](/docs/kafka/overview/) and [AWS](/docs/aws/overview/).

## Two different versions

The word means two things here, so it's worth being clear.

| | Who chooses it | Where it's written |
|---|---|---|
| **What Kafka to behave as** | You: `version = 4` | `doze.hcl` |
| **Which release of the module** | doze: the newest that fits | `doze.lock` |

`aws` has only the second.

## The lock file

The first time a project needs a module, doze takes the newest release that works with your doze, and writes it into `doze.lock` beside `doze.hcl`:

```text
modules:
    doze/kafka:
        version: 0.2.8
        protocol: 2
        engines:
            - "1"
            - "2"
            - "3"
            - "4"
        hashes:
            aarch64-apple-darwin: sha256:4f89efdd1c63…
            aarch64-unknown-linux-gnu: sha256:a4c6f79b946b…
            x86_64-unknown-linux-gnu: sha256:b5a24c60890e…
        doze: 0.3.0
```

From then on that release is used, by you and by everyone who has the file, until somebody changes it. A new release never arrives by surprise.

`hashes` has a checksum for each kind of computer, not just yours. That's how one file serves a team on Macs and Linux.

> Commit `doze.lock`. Without it, each person may get a different release.

You never need to write in it. If git leaves a conflict there, resolve it as usual, or delete the file and let `doze up` write a new one.

Programs that a `service` downloads are in the same file, under `downloads`. Their checksum is written down the first time and compared from then on. If somebody replaces the file behind an address, doze refuses it.

## Newer releases

```sh
$ doze modules
module   pinned   newest that fits
kafka    0.2.8    0.2.10
aws      0.3.15   0.3.15
  1 upgrade waiting · doze modules upgrade kafka
```

| | |
|---|---|
| `doze modules upgrade` | Moves all of the project's modules to the newest that fits |
| `doze modules upgrade kafka` | Moves one |
| `… --dry-run` | Shows from and to, and changes nothing |
| `… --check` | Changes nothing, and fails if one could move. For a build server |

Then run `doze up`, try it, and commit `doze.lock`. Data stays. If you want to go back, bring back the old `doze.lock` with git and run `doze up`.

If a release needs a newer doze than you have, doze says so, and which one.

## Why you can trust what it fetches

A module is a program that runs on your computer, so doze is careful about where it's from:

1. Each release is signed. The key to check it with is built into doze, so nobody can put another in its place.
2. The list of releases is signed too, so nobody can hide a newer one or point to a changed file unnoticed.
3. Before a file is unpacked, its checksum has to match `doze.lock` and its signature has to be good.

You can check again at any time:

```sh
$ doze modules verify
```

It says what it compared for each module, and fails if something doesn't match. [Security](/security/) shows the key itself.

Images are a different matter. They come from whoever made them, and doze doesn't check who that is. An image's tag can move to something newer; to fix one for good, add its digest: `postgres:18@sha256:…`.

## Without a network

A module that's in `doze.lock` and has been fetched once needs no network again. All projects share the copies in `~/.doze/modules`.

For the first fetch, doze has to reach `registry.doze-dev.com`, and GitHub, where the files are. In a closed network, `DOZE_REGISTRY` can point to a copy of the registry, by web address or as a folder. The same signatures are required, so a copy can't change anything. See [Offline](/docs/guides/offline/).

## What's coming

The [registry](/registry/) has a short list of the modules we plan to make next. There's no way yet for others to publish one.

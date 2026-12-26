---
title: Offline
lead: Everything runs on your computer, so a train or a plane is no problem once the parts are there. This page is about getting them there first.
---

doze has no account and no server of ours in the middle. What it needs the internet for is fetching things it doesn't have yet:

| | Fetched from | When |
|---|---|---|
| container images | the image's registry, such as Docker Hub | when the image isn't on your computer |
| the `kafka` and `aws` modules | doze's registry | when the build in `doze.lock` isn't on your computer |
| a service's `download` | the address you wrote | the first time |

Once they're there, they're used from there. `doze up` doesn't ask anybody whether there's something newer.

## Before you leave

With a connection, run the project once, all of it:

```sh
doze up --all
doze task
```

`doze up --all` fetches every image, module and download, and runs the installs and builds that your tasks do. `doze task` lists the tasks with how each last went, so you see one that never ran. Open the parts you'll need, and look at `doze status`.

The same for another branch, if you'll switch to one: it may have other images. To fetch a single image without starting anything, `doze containers pull postgres:18`.

What doze doesn't fetch is what your own tools fetch. `npm ci`, `go mod download` and `bundle install` need the internet, or a full cache. So does a task that runs again because its lock file changed.

> Don't clean up just before you go. An image you delete has to be downloaded again.

## What works without a connection

- Starting, stopping, sleeping and waking.
- `.doze` names. doze answers them itself, on your computer.
- `https` for those names, since doze makes the certificates.
- S3, SQS, Lambda and the rest of AWS, and Kafka. They're programs on your computer, and that's the point of them.
- Email, which is caught and never sent.
- `doze lint`, `doze fmt`, `doze add postgres`, and `doze modules docs` for a module you have.

## What doesn't

| | |
|---|---|
| an image you've never had | `doze up` says which one it couldn't pull. The rest of the project can still start: `doze up api`, by name |
| `doze modules upgrade`, `doze update` | they ask for something newer |
| `doze modules verify` | it compares with the registry |
| other people's services | a payment provider's test server isn't on your laptop. Give your code a pretend one, chosen by a [variable](/docs/guides/env-and-secrets/#variables-with-a-type) |

## A pretend one for the outside world

Put the choice in the file, and the project works on a plane by default:

```hcl
variable "payments" {
  type        = string
  default     = "fake"
  description = "fake, or stripe to use the test account"
}

app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    PAYMENTS_URL = {
      fake   = app.fake-payments.url
      stripe = "https://api.stripe.com"
    }[var.payments]
  }
}

app "fake-payments" {
  run  = "node test/fake-payments.js"
  port = 3900
}
```

## Slow or shut-off networks

**Behind a company proxy.** Containers have settings for a proxy and for a mirror of Docker Hub: [Memory, proxies and mirrors](/docs/containers/settings/).

**No way to our registry.** `DOZE_REGISTRY` says where modules come from. It takes another address, or a folder with a copy of the registry in it. What's fetched is checked against doze's signature either way.

**No check for updates.** Once a day, after a command, doze asks its registry if there's a newer version, and prints a line if so. `DOZE_NO_UPDATE_NOTIFIER=1` turns that off. Without a connection it gives up quietly.

What doze sends and to whom is on [What doze puts on your computer](/docs/idea/on-your-computer/).

---
title: Email
lead: Catch every email your project sends, read it in the browser, and be sure that no customer ever gets a test message.
---

Mailpit is a small program that accepts mail and shows it on a web page. It delivers nothing. Run it beside your app:

```hcl
stack = "shop"

service "mailpit" {
  run     = "./mailpit --smtp $HOST:$PORT --listen 127.0.0.1:8025"
  port    = 1025
  console = "http://127.0.0.1:8025"

  download = {
    mac       = "${local.mailpit}-darwin-arm64.tar.gz"
    mac_intel = "${local.mailpit}-darwin-amd64.tar.gz"
    linux     = "${local.mailpit}-linux-amd64.tar.gz"
    linux_arm = "${local.mailpit}-linux-arm64.tar.gz"
  }
}

locals {
  github  = "https://github.com/axllent/mailpit/releases/download"
  mailpit = "${local.github}/v1.21.8/mailpit"
}

app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    SMTP_HOST = service.mailpit.host
    SMTP_PORT = service.mailpit.port
  }
}
```

Send something from your app, and open `http://mailpit.shop.doze`. Your mail is there, as the reader would see it, with the plain text and the raw message beside it.

A `service` is a program that isn't yours. doze downloads it once, writes down its checksum, and runs it like your own. `port` is where mail comes in; `console` is where its web page is. Both wake it.

## Keep the mail

This one forgets its mail when it sleeps. To keep it, give Mailpit a file: add `--database $DATA/mail.db` to the `run` line. `$DATA` is a folder doze keeps for the service. `doze reset mailpit` empties it.

## Point your code at it

Mailpit wants no user, no password and no TLS.

| | |
|---|---|
| Nodemailer | `createTransport({ host: process.env.SMTP_HOST, port: process.env.SMTP_PORT, secure: false })` |
| Django | `EMAIL_HOST = os.environ["SMTP_HOST"]` and `EMAIL_PORT = int(os.environ["SMTP_PORT"])` |
| Rails | `config.action_mailer.smtp_settings = { address: ENV["SMTP_HOST"], port: ENV["SMTP_PORT"] }` |
| Laravel | set `MAIL_MAILER = "smtp"`, `MAIL_HOST` and `MAIL_PORT` in the block instead |
| Spring Boot | set `SPRING_MAIL_HOST` and `SPRING_MAIL_PORT` in the block instead |
| Go | `smtp.SendMail(os.Getenv("SMTP_ADDR"), nil, from, to, msg)`, with `SMTP_ADDR = service.mailpit.address` |

> Links in an email should open your app, so your code needs its public address. Write it out, `SITE_URL = "http://web.shop.doze"`, and don't use `app.web.url`. A mail program doesn't need the website to be awake, and a reference would hold it awake.

## As a container

If the rest of your project runs in containers, this may fit better. `doze add mailpit` writes it for you:

```hcl
container "mailpit" {
  image = "axllent/mailpit:v1.35"
  port  = 1025
  ready = tcp()
  url   = "smtp://$HOST:$PORT"

  port "web" {
    port = 8025
  }

  env = {
    MP_DATABASE = "/data/mailpit.db"
  }

  volume "data" {
    path = "/data"
  }
}
```

Mail comes in at 1025, and the page is the second port, `web`. Open it at `http://mailpit.shop.doze`, or with `doze open --console mailpit`. This one keeps its mail on the volume.

In your app, write `container.mailpit.host` and `container.mailpit.port` where the example above says `service`.

## If you send with AWS SES

Then you don't need Mailpit. The `aws` module takes the same calls your code makes to SES, keeps each message, and shows it in its console:

```hcl
module aws "cloud" {}

app "api" {
  run  = "npm run dev"
  port = 3000

  env = env_of(module.cloud)
}
```

`doze open --console cloud` opens the console; the mail is under SES. You can also make a message bounce there, to see what your code does about it. As on AWS, the sender has to be a verified identity first. [Email with doze-cloud](/docs/aws/email/) covers it.

## Test that an email was sent

Both can be asked by a test. Mailpit has an API at the address of its page:

```js
const mail = "http://mailpit.shop.doze/api/v1/search";
const found = await fetch(`${mail}?query=to:ann@example.net`);
const { messages } = await found.json();
expect(messages[0].Subject).toBe("Verify your address");
```

Use a new address for each test, `ann+${Date.now()}@example.net`, and tests don't see each other's mail. For SES, the kept messages are at `/_doze/ses/messages`: see [In your tests](/docs/aws/tests/).

## Send a real one

Sometimes you want to see a message in a real mailbox, on a real phone. Let a variable choose the server, with the `mailpit` block as it was:

```hcl
variable "real" {
  type    = bool
  default = false
}

app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    SMTP_HOST = var.real ? "smtp.example.com" : service.mailpit.host
    SMTP_PORT = var.real ? 587 : service.mailpit.port
  }
}
```

`doze up --var real=true` uses the real server, and the next plain `doze up` is safe again. The [SES relay](/registry/doze/aws/ses/) is stricter: it sends only to the addresses you list.

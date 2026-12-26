---
title: Email
lead: Catch every email your project sends, read it in the browser, and be sure that no customer ever gets a test message.
---

Mailpit is a small program that accepts mail and shows it on a web page. It delivers nothing. [Its recipe](/recipes/mailpit/) has the block to copy into `doze.hcl`, as a container or as a program installed on your computer.

Give your app its address:

```hcl
app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    SMTP_HOST = container.mailpit.host
    SMTP_PORT = container.mailpit.port
  }
}
```

If you took the installed one, write `service` where this page says `container`.

Send something from your app, and open `http://mailpit.shop.doze`, with your project's name for `shop`. Your mail is there, as the reader would see it, with the plain text and the raw message beside it.

Mailpit sleeps when no mail arrives and nobody has its page open. A new message wakes it, and so does opening the page. The mail it has stays; `doze reset mailpit` empties the inbox.

## Point your code at it

Mailpit wants no user, no password and no TLS.

| | |
|---|---|
| Nodemailer | `createTransport({ host: process.env.SMTP_HOST, port: process.env.SMTP_PORT, secure: false })` |
| Django | `EMAIL_HOST = os.environ["SMTP_HOST"]` and `EMAIL_PORT = int(os.environ["SMTP_PORT"])` |
| Rails | `config.action_mailer.smtp_settings = { address: ENV["SMTP_HOST"], port: ENV["SMTP_PORT"] }` |
| Laravel | set `MAIL_MAILER = "smtp"`, `MAIL_HOST` and `MAIL_PORT` in the block instead |
| Spring Boot | set `SPRING_MAIL_HOST` and `SPRING_MAIL_PORT` in the block instead |
| Go | `smtp.SendMail(os.Getenv("SMTP_ADDR"), nil, from, to, msg)`, with `SMTP_ADDR = container.mailpit.address` |

> Links in an email should open your app, so your code needs its public address. Write it out, `SITE_URL = "http://web.shop.doze"`, and don't use `app.web.url`. A mail program doesn't need the website to be awake, and a reference would hold it awake.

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

Sometimes you want to see a message in a real mailbox, on a real phone. Let a variable choose the server, and leave the `mailpit` block as it is:

```hcl
variable "real" {
  type    = bool
  default = false
}

app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    SMTP_HOST = var.real ? "smtp.example.com" : container.mailpit.host
    SMTP_PORT = var.real ? 587 : container.mailpit.port
  }
}
```

`doze up --var real=true` uses the real server, and the next plain `doze up` is safe again. The [SES relay](/registry/doze/aws/ses/) is stricter: it sends only to the addresses you list.

---
title: Email
lead: Your code sends mail through SES as it does on AWS. Nothing leaves your computer. You read each message in the console, or in a test.
---

If you use SMTP and not SES, you want [Mailpit](/docs/guides/email/) instead.

## Send one

As on AWS, the sender must be an identity you've verified. Here it's verified the moment you make it:

```sh
$ aws sesv2 create-email-identity --email-identity example.com
{
    "IdentityType": "DOMAIN",
    "VerifiedForSendingStatus": true,
    …
$ aws sesv2 send-email --from-email-address orders@example.com \
    --destination ToAddresses=ann@example.net \
    --content 'Simple={Subject={Data=Your order},
      Body={Text={Data="2 x oat milk, on its way"}}}'
```

A domain covers every address in it. A single address, `ann@example.org`, can be an identity as well. If the sender isn't one, the answer is `MessageRejected`, and that's the first thing everybody meets.

In a project, `doze.hcl` can't declare identities. Make them in the script that sets up your data, in a [task](/docs/guides/migrations-and-seeds/). Both versions of the API work and share everything.

## Read it

```sh
$ doze open --console aws
```

Then **Resources**, **SES**. By hand it's `http://127.0.0.1:4567/resources/ses/sent`. The log also has a line with a link for each message.

![Sent mail in the console, by recipient, with one message open](/media/aws-ses.webp)

On the left is everybody who got mail, then their messages, then the message: as it looks, as text, its headers, its attachments, and what became of it. Pictures from the web are blocked until you ask. New mail appears within a few seconds, `j` and `k` go through the list, and **Open latest** does what it says.

The newest 1,000 messages are kept, or 50 MB of them. They survive a restart.

## Read it from a program

The same is there as JSON, for tests and scripts:

```sh
$ curl -s 'http://127.0.0.1:4566/_doze/ses/messages?to=ann@example.net'
```

| Request | |
|---|---|
| `GET /_doze/ses/messages` | The messages, newest first |
| `GET /_doze/ses/messages/<id>` | One, with `message.text`, `message.html`, headers, attachments and events |
| `GET /_doze/ses/messages/<id>/raw` | As it was sent |
| `GET /_doze/ses/messages/<id>/attachments/<n>` | One attachment |
| `GET /_doze/ses/recipients` | Every address, with how many messages and when the last one came |
| `DELETE /_doze/ses/messages` | Deletes them, and answers `{"deleted": 3}` |
| `POST /_doze/ses/messages/<id>/bounce` | Makes it [bounce](#bounces-and-complaints) |
| `POST /_doze/ses/messages/<id>/complaint` | The recipient complains |
| `GET /_doze/ses/settings` | The mail settings, never the password |

The list, the recipients and the delete take filters. All that you give must fit:

| Filter | |
|---|---|
| `to`, `from` | An address. `*` stands for anything: `to=ann*` |
| `subject` | A part of the subject |
| `q` | A part of the subject, the sender or a recipient |
| `since` | A time, `2026-12-10T09:00:00Z` or milliseconds |
| `region` | One region |
| `limit` | How many |

[In your tests](/docs/aws/tests/#read-the-mail) has a test that follows the link in a sign-up mail. In a project, use the module's address, such as `http://aws.market.doze:4566`.

## Bounces and complaints

Mail that can't be delivered comes back, and AWS can stop an account's sending when that happens too often. Code that handles it is hard to test, unless you can make it happen.

**With a special recipient**, the same ones AWS has:

| Send to | And |
|---|---|
| `success@simulator.amazonses.com` | It's delivered |
| `bounce@simulator.amazonses.com` | It bounces, for good |
| `complaint@simulator.amazonses.com` | It's delivered, and the recipient calls it spam |
| `ooto@simulator.amazonses.com` | It's delivered. The out-of-office answer isn't sent. |
| `suppressionlist@simulator.amazonses.com` | It bounces, as if the address were blocked |

Add something after a `+` to tell them apart: `bounce+order-42@simulator.amazonses.com`.

**With a message that's already sent**, press the button in the console, or:

```sh
$ curl -s -X POST -H 'content-type: application/json' \
    -d '{"recipient": "ann@example.net"}' \
    "http://127.0.0.1:4566/_doze/ses/messages/$ID/bounce"
```

Add `"bounceType": "Transient"` for one that passes, such as a full mailbox.

Either way, the event goes where you told SES to send events: to a topic, an event bus or CloudWatch, in AWS's own JSON. After a real address bounced or complained it's on the suppression list, and the next mail to it bounces by itself, as on AWS. The console lists those under **Suppressed**.

Opens and clicks are never reported, since nobody opens anything.

## Templates

SES templates work, with values, `if`, `each` and the other common parts. The console shows a template next to a preview of it with your data. If a value is missing, the send is accepted and fails afterwards with a `Rendering Failure` event. That's how AWS does it, and why such mistakes go unnoticed.

## Like a new account

A new AWS account is in a "sandbox": it can write only to verified addresses, and 200 messages a day. To see what your code does then:

```hcl
stack = "market"

module aws "aws" {
  ses {
    sandbox = true
  }
}
```

By hand, `doze-cloud aws --ses-sandbox`.

## A real copy in a real mailbox

Sometimes you have to see a mail on a real phone. doze-cloud can send a copy through a mail server of yours, to the addresses you list and to no others:

```hcl
stack = "market"

module aws "aws" {
  ses {
    relay {
      host          = "smtp.example.com"
      username      = "me@example.com"
      password_file = "secrets/smtp-password"
      allow         = ["me+*@example.com", "*@our-team.example"]
    }
  }
}
```

> Keep `allow` short. With test data full of real customers, this list is what stands between them and your test mail. With an empty list nothing is sent.

- The password is the first line of that file. Keep it out of git.
- `port` is 587 and `tls` is `"starttls"` unless you change them. The others are `"tls"`, for port 465, and `"none"`, for a mail catcher on your computer.
- The message's page says what became of the copy. In the console, **Account** has **Send test email**.

By hand, the same goes into `doze-cloud-aws.toml`:

```toml
ses-relay-host = "smtp.example.com"
ses-relay-port = 587
ses-relay-tls = "starttls"
ses-relay-username = "me@example.com"
ses-relay-password-file = "smtp-password"
ses-relay-allow = ["me+*@example.com", "*@our-team.example"]
```

The password can also come from the variable `DOZE_CLOUD_AWS_SES_RELAY_PASSWORD`.

## What isn't there

- **Receiving mail.** Rules for incoming mail are accepted and nothing arrives.
- **SMTP.** SES's mail server isn't there, only its API.
- **What AWS measures about real delivery:** reputation, dedicated addresses, the deliverability pages.
- **Firehose** as a place for events. They're kept as a setting and not delivered.

[SES](/cloud/aws/ses/) and [SES v2](/cloud/aws/ses-v2/) have every operation.

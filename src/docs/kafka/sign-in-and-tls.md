---
title: Sign-in and TLS
lead: The broker is open to begin with, because only your own computer can reach it. Turn on users, permissions and encryption when you want to test them, or when others can connect.
---

> These are options of the broker itself. A `module kafka` block in `doze.hcl` can't set users or TLS. To test them, [run the broker by hand](/docs/kafka/alone/) next to your project. You can do that with sign-in alone; TLS needs a build from source.

## Users

Put them in a file, one to a line, and keep it readable only by you:

```sh
$ cat users.txt
admin:orchard
shop:basil
$ chmod 600 users.txt

$ ./doze-broker --sasl-mechanisms PLAIN,SCRAM-SHA-256 \
    --sasl-users-file users.txt --acl-super-user User:admin
INFO doze_broker: SASL is on: clients must log in
     mechanisms=PLAIN,SCRAM-SHA-256 configured_users=2
INFO doze_broker::run: listening addr=127.0.0.1:9092
```

From now on every client has to sign in. (SASL is Kafka's word for signing in.) The ways to do it are `PLAIN`, `SCRAM-SHA-256` and `SCRAM-SHA-512`. Allow the ones your production broker has.

| Give users with | Note |
|---|---|
| `--sasl-users-file <file>` | Best. Empty lines and lines with `#` are skipped. |
| `DOZE_KAFKA_SASL_USERS` | `name:password` pairs with commas between |
| `--sasl-user name:password` | Quick, but the password shows in the list of running programs |

These users come from your command each time and aren't stored.

You can also make users while the broker runs, the way you would on a real one, with `kafka-configs.sh --alter --entity-type users`. Those are stored with the data. They can use SCRAM only, and they can't sign in to the schema registry.

If sign-in is on and there's no user at all, the broker doesn't start, since nobody could ever get in.

A wrong password is answered after a short pause, to make guessing slow. `--sasl-failed-login-delay` changes it.

### The client's side

For Java and everything built like it:

```properties
security.protocol=SASL_PLAINTEXT
sasl.mechanism=SCRAM-SHA-256
sasl.jaas.config=\
  org.apache.kafka.common.security.scram.ScramLoginModule \
  required username="shop" password="basil";
```

For librdkafka and kcat:

```sh
$ kcat -b 127.0.0.1:9092 -L \
    -X security.protocol=SASL_PLAINTEXT \
    -X sasl.mechanism=SCRAM-SHA-256 \
    -X sasl.username=shop -X sasl.password=basil
```

For kafkajs:

```ts
const kafka = new Kafka({
  clientId: "orders",
  brokers: ["127.0.0.1:9092"],
  sasl: {
    mechanism: "scram-sha-256",
    username: "shop",
    password: "basil",
  },
});
```

A client that signs in wrongly gets "authentication failed". One that doesn't sign in at all is simply disconnected, and most say something vague such as "all brokers are down".

## Permissions

Signing in says who you are. An ACL, a permission, says what you may do.

As it comes, the broker allows everything that no ACL forbids. That suits a laptop. Kafka itself is the other way round: nothing is allowed until an ACL says so. To test what your service really needs in production, start it like that:

```sh
$ ./doze-broker --sasl-mechanisms SCRAM-SHA-256 \
    --sasl-users-file users.txt \
    --acl-super-user User:admin --acl-default deny
```

`shop` now gets "Topic authorization failed" for everything. A super user is never refused, so you always have a way in. Let `shop` write to and read from the order topics:

```sh
$ kafka-acls.sh --bootstrap-server 127.0.0.1:9092 \
    --command-config admin.properties \
    --add --allow-principal User:shop \
    --operation Read --operation Write --operation Describe \
    --topic orders. --resource-pattern-type prefixed
```

A program that reads with a group needs `Read` on the group as well. The console's **Access** page makes and removes ACLs too, and shows the users and [quotas](#quotas).

How a request is judged, in this order:

1. A super user may do it.
2. An ACL that denies it wins over one that allows it.
3. If an ACL allows it, it's allowed.
4. Otherwise `--acl-default` decides.

ACLs can be for topics, groups, the cluster and transactional ids, for one name or for all that begin with something. They're stored with the data. A client that hasn't signed in is called `User:ANONYMOUS`.

> With the default of `allow`, every signed-in user can also change users and permissions. If several people share a broker, use `--acl-default deny`, and name an administrator with `--acl-super-user`.

### Quotas

Limits on how much a user or a client may send or read are set on the **Access** page or with `kafka-configs.sh`.

## TLS

TLS encrypts the connection, and lets the client check that it's talking to the right broker. You need a certificate and its key, and [a build from source](/docs/kafka/alone/#get-everything-from-source):

```sh
$ openssl req -x509 -newkey rsa:2048 -nodes -days 30 \
    -keyout key.pem -out cert.pem -subj /CN=localhost \
    -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1'
$ chmod 600 key.pem

$ ./doze-broker --tls-cert cert.pem --tls-key key.pem
INFO doze_broker: TLS is on: clients must connect with TLS
     (1.2 or newer) cert=cert.pem
```

Clients must trust that certificate:

```sh
$ kcat -b 127.0.0.1:9092 -L -X security.protocol=SSL \
    -X ssl.ca.location=cert.pem
 1 brokers:
  broker 1 at 127.0.0.1:9092 (controller)
```

- There's one port. With TLS on, every client has to use it.
- With sign-in and TLS together, the client's protocol is `SASL_SSL`.
- The certificate file has the broker's own certificate first, then the ones above it. The key mustn't have a password.
- The schema registry uses the same certificate and moves to `https`. `--schema-registry-tls=false` leaves it on http.
- The console stays on http.

## Tokens

Delegation tokens, which Kafka hands to short-lived workers, are off until you give a key to sign them with, best in `DOZE_KAFKA_DELEGATION_TOKEN_SECRET_KEY`. They last a day, a week with renewals, and only count together with sign-in. A new key makes all old tokens worthless. [Every setting](/docs/kafka/settings/#sign-in-permissions-and-tls) has the times.

## The console has no login

Whoever can open the console can do everything: read messages, change permissions, delete topics. That's why it's on `127.0.0.1` only, and why these rules exist:

- It answers only to `localhost`, IP addresses and the names you allow with `--console-allow-host`. So a web page you visit can't reach it behind your back.
- If you protected the broker and then serve the console to the network, the broker refuses to start, because the console would be the open door beside the locked one. `--console-unprotected` says that you know.
- If the broker is open and the console is on the network, it stops answering other computers as soon as the broker has an ACL.
- The Lab is off when the console is on the network.
- `--console=false` turns it off. Do that on a computer you share.

## Before others can connect

If you start the broker with `--listen 0.0.0.0:9092`, anyone on your network can reach it. Then:

1. Turn on sign-in, and TLS if you can. Without TLS, `PLAIN` sends passwords as they are; prefer `SCRAM`.
2. Use `--acl-default deny` with a super user.
3. Leave the console where it is.

## What it doesn't have

Client certificates, Kerberos (`GSSAPI`), OAuth (`OAUTHBEARER`), and signing in again on an open connection. A changed password counts from the next connection.

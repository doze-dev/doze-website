---
title: https and your own domains
lead: Every app already has an https address that your browser trusts. When a sign-in provider or a customer's name needs a real domain, you can point one at your laptop.
---

## https on every name

There's nothing to write for this:

```hcl
stack = "shop"

app "web" {
  run  = "npm run dev"
  port = 5173
}
```

Open `https://web.shop.doze`. Your program goes on speaking plain http. doze answers the browser, takes care of the certificate and passes the request on:

```text
 browser ── https ──▶ doze ── http ──▶ your program
            trusted        X-Forwarded-Proto: https
```

It needs the one-time set-up that makes names open on your computer, `doze doctor --fix`, which asks for your password once. [Names and addresses](/docs/idea/names/) explains what it changes. The browser may have to be started again afterwards.

`http://web.shop.doze` works as well, and isn't redirected. Use whichever you need.

Why bother with https on a laptop? Browsers hold back some features on a plain http page: secure cookies, the camera, service workers, passkeys, copying to the clipboard. On `localhost` they make an exception, and on any other name they don't.

## Where the certificate comes from

doze makes a certificate authority on your computer, and with your password your system trusts it. It signs a certificate for each name when it's first used, and renews them itself. Its key never leaves your computer, and it isn't the same as anybody else's.

Browsers and most programs use the system's list. Some programs bring a list of their own, so doze gives your apps variables that point at one with its certificate in it:

| Program | Reads |
|---|---|
| Node.js | `NODE_EXTRA_CA_CERTS` |
| OpenSSL, curl on Linux, Ruby | `SSL_CERT_FILE` |
| Python's requests | `REQUESTS_CA_BUNDLE` |

Containers in your project trust it too, unless you write `trust_doze_ca = false`. For a program you start in your own terminal, `eval "$(doze env)"` sets the same variables.

Java keeps its own store and reads none of these. Between your own programs use http, which `app.api.url` gives you anyway.

## Your own domain

Some things don't accept a name that ends in `.doze`. Google and other sign-in providers send people back only to a real domain. Or your product gives each customer a name, `acme.shop.example.com`, and you want to see that work.

List the names on the app:

```hcl
stack = "shop"

app "web" {
  run     = "npm run dev"
  port    = 5173
  domains = ["dev.example.com", "*.dev.example.com"]
}
```

Then, in this order:

```sh
doze up
doze trust
```

`doze up` first, because that's when doze writes down which domains the project has. `doze trust` asks for your password once, sends lookups of those names to doze, and tells you:

```text
✓ https://dev.example.com once the stack is up
```

(“Stack” is the command's word for your running project.)

Now `https://dev.example.com` opens your app, with a certificate your browser trusts. Three things to know:

- **Only on this computer.** Nothing changes in the domain's real DNS, and nobody else sees your laptop. You don't even have to own the domain, though it's wise to use one you do.
- **http goes to https** for these names, unlike the `.doze` ones.
- **With the project down, the real answer is back.** doze passes the lookup on when it doesn't have the name.

So prefer a name below yours, like `dev.example.com`. If you list `example.com` itself, you can't see your real site while the project is up.

### What may be in the list

| | |
|---|---|
| `dev.example.com` | one name |
| `*.dev.example.com` | every name below it. The star is only for the first part |
| `example.localhost`, `web.shop.doze`, `127.0.0.1` | refused |
| `*.com`, `*.github.io` | refused: other people's names are under them |

Only an `app` can have `domains`, and it needs names: they're on unless your file says `names = false`, and open after [the set-up](/docs/idea/names/#the-one-time-set-up).

### Sign in with Google, GitHub and others

1. Add `domains = ["dev.example.com"]` and run the two commands above.
2. In the provider's settings, add `https://dev.example.com/auth/callback`, or whatever path your app uses, as a redirect address.
3. Tell your app its address, so that it asks for the same one:

```hcl
app "web" {
  run     = "npm run dev"
  port    = 5173
  domains = ["dev.example.com"]

  env = {
    PUBLIC_URL    = "https://dev.example.com"
    GOOGLE_ID     = env("GOOGLE_ID", "")
    GOOGLE_SECRET = env("GOOGLE_SECRET", "")
  }
}
```

The provider only sends the browser there, and the browser is on your computer. That's why it works with a name nobody else can open. A **webhook** is different: the provider's server calls you, and it can't reach your laptop this way. You need a tunnel for that.

### A certificate you already have

Give it with `cert` and `key`, and doze serves that instead of making one:

```hcl
app "web" {
  run     = "npm run dev"
  port    = 5173
  domains = ["dev.example.com"]
  cert    = "certs/dev.example.com.pem"
  key     = "certs/dev.example.com-key.pem"
}
```

Both or neither, and it must cover each domain in the list. Keep the key out of git.

### Look, and undo

```sh
doze trust --check      # what is set up; changes nothing
doze trust --dry-run    # the script it would run with your password
doze trust --remove     # take this project's domains away again
```

`--remove` leaves the certificate authority trusted, since your `.doze` names use it too. [Uninstall](/docs/help/uninstall/) takes away everything.

## Tell your framework it's behind https

Your program gets plain http, so on its own it would build `http://` links. doze says how the visitor came, in the usual headers: `X-Forwarded-Proto`, `X-Forwarded-Host` and `X-Forwarded-For`. The `Host` header stays as the visitor typed it. Most frameworks want to be told to believe them:

| | |
|---|---|
| Express | `app.set("trust proxy", "loopback")` |
| Django | `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")` |
| Rails | nothing in development |
| Spring Boot | `server.forward-headers-strategy=framework` |
| Laravel | `$middleware->trustProxies(at: '127.0.0.1')` |
| uvicorn | nothing: it trusts `127.0.0.1` already |

Some also check which names they answer to. Add yours to the same list as `.doze`; [Web front ends](/docs/guides/frontends/#names-the-dev-server-doesnt-know) has them.

## When it doesn't open

| You see | Do |
|---|---|
| “can't find the server” for a `.doze` name | `doze doctor` says what's missing; `doze doctor --fix` sets it up |
| a certificate warning | the same; then quit the browser and open it again |
| the real website, not your app | the project isn't up, or `doze trust` hasn't run since you added the domain. `doze trust --check` tells you which |
| “no domains recorded for this stack” | run `doze up` first, then `doze trust` |
| a program that isn't a browser refuses the certificate | it has its own list: see [above](#where-the-certificate-comes-from) |

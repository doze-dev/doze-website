---
title: Web front ends
lead: Run Vite, Next.js and other dev servers with live reload, and connect the page to your API without fighting CORS.
---

A dev server is an app like any other. It has to listen on the port doze gives it, and to accept the name you open it by. For Vite:

```hcl
app "web" {
  dir   = "web"
  run   = "npm run dev"
  port  = 5173
  ready = http("/")
  after = [task.install]

  env = {
    API_URL = app.api.url
  }
}

task "install" {
  dir    = "web"
  run    = "npm ci"
  inputs = ["package.json", "package-lock.json"]
}

app "api" {
  dir  = "api"
  run  = "npm run dev"
  port = 3000
}
```

```ts
// web/vite.config.ts
import { defineConfig } from "vite";

export default defineConfig({
  server: {
    host: process.env.HOST ?? "127.0.0.1",
    port: Number(process.env.PORT ?? 5173),
    strictPort: true,
    allowedHosts: [".doze"],
    proxy: {
      "/api": process.env.API_URL ?? "http://127.0.0.1:3000",
    },
  },
});
```

`doze up`, and open `http://web.shop.doze`. Live reload works as it does without doze.

| Line | Why |
|---|---|
| `host`, `port` | doze listens on 5173 itself and passes visitors to this port |
| `strictPort` | without it Vite quietly takes the next free port when this one is busy, and doze would wait for nothing |
| `allowedHosts` | Vite answers only names it knows, and `web.shop.doze` is new to it |
| `proxy` | the page asks its own address for `/api`, and Vite passes it on |

The fallbacks after `??` keep `npm run dev` working on its own.

## Let the page call your API

There are two ways. The first is less trouble.

### Through the dev server

The page fetches `/api/products` from the address it came from. The dev server passes it on to the API.

```text
 browser ──▶ web.shop.doze ──▶ dev server ──/api──▶ api
              one address, so no CORS and simple cookies
```

That's the `proxy` line above. `API_URL` is read by the dev server and never reaches the browser. In production, whatever is in front of your site does the same job.

### Straight from the browser

If your page calls the API at an address of its own, give it one the browser can open. `app.api.url` is such an address:

```hcl
app "web" {
  run  = "npm run dev"
  port = 5173

  env = {
    VITE_API_URL = app.api.url
  }
}

app "api" {
  run  = "npm run api"
  port = 3000

  env = {
    CORS_ORIGINS = "http://web.shop.doze,http://web.shop.doze:5173"
  }
}
```

- **CORS compares the whole address, port too.** You can open the page as `web.shop.doze` or `web.shop.doze:5173`, and to a browser those are two origins. Allow both, and `https://web.shop.doze` if you use it.
- **An https page can't call an http API.** If you open the page with https, write the address yourself: `VITE_API_URL = "https://api.shop.doze"`, with `after = [app.api]` so that doze still knows the page needs it.
- **Cookies work across the two.** `web.shop.doze` and `api.shop.doze` are the same site to a browser, so a `SameSite=Lax` cookie is sent. The fetch needs `credentials: "include"`, and the API must allow credentials.

Only variables with the right prefix reach the browser: `VITE_` for Vite, `NEXT_PUBLIC_` for Next.js, `PUBLIC_` for Astro and SvelteKit. Never give a secret that prefix.

## Next.js

```hcl
app "web" {
  run   = "npx next dev -H $HOST -p $PORT"
  port  = 3000
  ready = http("/")

  env = {
    DATABASE_URL = container.db.url
  }
}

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

```js
// next.config.js
module.exports = {
  allowedDevOrigins: ["*.shop.doze"],
};
```

Server code reads `DATABASE_URL` as usual. `ready = http("/")` has the first page compiled before doze says it's ready, so your first visit is quick and the start takes longer. Use `/api/health` or leave it out if the front page is slow.

## Other dev servers

| | The `run` line | Names |
|---|---|---|
| Astro | `npx astro dev --host $HOST --port $PORT` | `server: { allowedHosts: [".doze"] }` in `astro.config` |
| SvelteKit, React Router, TanStack Start | `npx vite dev --host $HOST --port $PORT --strictPort` | `server.allowedHosts` in `vite.config` |
| Nuxt | `npx nuxt dev --host $HOST --port $PORT` | `vite.server.allowedHosts` in `nuxt.config` |
| Angular | `npx ng serve --host $HOST --port $PORT` | `"allowedHosts": [".doze"]` under `serve` in `angular.json` |
| webpack-dev-server | `npx webpack serve --host $HOST --port $PORT` | `devServer: { allowedHosts: [".doze"] }` |
| Storybook | `npx storybook dev --host $HOST -p $PORT --ci` | |

## Names the dev server doesn't know

Dev servers refuse names they weren't told about, so that a strange website can't read your code through your own browser. You'll see “Blocked request. This host is not allowed” from Vite, or “Blocked hosts” from Rails.

Add `.doze`, with the dot in front, to the list. It covers every project. The other common ones:

| | |
|---|---|
| Django | `ALLOWED_HOSTS = [".doze"]`, and `CSRF_TRUSTED_ORIGINS = ["http://*.shop.doze", "https://*.shop.doze"]` for forms |
| Rails | `config.hosts << ".doze"` |

If you use [a domain of your own](/docs/guides/https-and-domains/#your-own-domain), add that too.

## A tab keeps it awake

Live reload works over a WebSocket, a connection that stays open as long as the tab does. An open connection keeps an app awake, and the app keeps what it uses awake. So one forgotten tab can hold the whole project up. `doze why web` shows it. Close the tab, and it all goes to sleep two minutes later.

The other way round, if a page was asleep, the tab reconnects by itself when the server is back.

## Try the real build

What you ship is often a folder of files, and it can behave differently from the dev server. Build it in a task and serve it on the side:

```hcl
app "preview" {
  dir   = "web"
  run   = "npx vite preview --host $HOST --port $PORT --strictPort"
  port  = 4173
  after = [task.build-web]
}

task "build-web" {
  dir     = "web"
  run     = "npm run build"
  inputs  = ["package.json", "index.html", "src/**/*"]
  outputs = ["dist/index.html"]
}
```

`vite preview` has a list of names of its own: `preview: { allowedHosts: [".doze"] }`.

## On your phone

The names and addresses doze gives are only for your own computer, so a phone on the same Wi-Fi can't open them. To try the page on a phone, run the dev server by itself for that: `npx vite --host`, in the `web` folder, prints an address the phone can use. Its calls to the API still go through the proxy to doze.

## When the page doesn't open

| You see | Do |
|---|---|
| “Blocked request. This host … is not allowed” | add `.doze` to the allowed names |
| “web listens on :5173, not on $PORT” in the log | pass `--port $PORT`, or read `PORT` in the config |
| the page opens and never reloads | the browser console says which address it tried; a fixed `hmr.port` or `hmr.host` in the config is the usual reason. Take it out |
| a CORS error | the address in the error has to be in your API's list, letter for letter |
| an error for `/api` only | the API didn't start: `doze logs api` |

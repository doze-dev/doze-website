---
title: References and functions
lead: What you can write where doze.hcl takes a value. Values from other blocks, text with values in it, conditions, loops, and every function with what it gives back.
---

Most arguments take a plain value: `"text"`, `3000`, `true`, a list `["a", "b"]` or a map `{ key = "value" }`. Any of them can also be worked out.

```hcl
variable "debug" {
  type    = bool
  default = false
}

container "db" {
  image = "postgres:18"
  port  = 5432
  url   = "postgres://app@$HOST:$PORT/app"
}

app "api" {
  run  = "npm run dev"
  port = 3000

  env = {
    DATABASE_URL = container.db.url
    GREETING     = "Listening for ${upper("shop")}"
    LOG_LEVEL    = var.debug ? "debug" : "info"
    STRIPE_KEY   = env("STRIPE_KEY", "not-set")
  }
}
```

## Reading another block

Write the block's kind, its name and what you want: `container.db.url`. Reading a block also makes this one [wait for it](/docs/reference/doze-hcl/#after).

| What you read | `app` | `container` | `service` | `module` | `task` |
|---|---|---|---|---|---|
| `name` | yes | yes | yes | yes | yes |
| `address`: host and port, `api.shop.doze:3000` | yes | yes | yes | yes | |
| `host`, `port` | yes | yes | yes | yes | |
| `url` | `http://` and its address | its `url`, else `http://` and its address | only if it has a `url` | from the module | |
| `data`: its folder | | not when shared | yes | | |
| `env`: a map of the variables clients expect | empty | | | yes | |
| `env_var`: the name of that variable | empty | | | yes | |
| `ports`: its [further ports](/docs/reference/doze-hcl/#more-ports) | | yes | | | |
| `engine`: what runs it | yes | | | yes | |
| `socket`: when it listens on one | yes | | | yes | |

`ports` has an entry for each `port` block of a container, by its name. Each has `name`, `address`, `host`, `port` and `url`, as in `container.rabbitmq.ports.web.url`.

A module adds some of its own; its [registry page](/registry/) lists them.

An app, container or service without a `port` has no `address` and no `url`. One whose port is `udp` has no `url` unless it writes one. Without names, `host` is `127.0.0.1` everywhere: with `names = false`, and on a computer that [isn't set up for them](/docs/idea/names/#before-its-done).

A container sees a different `localhost` from your computer's, so doze changes `127.0.0.1` to `host.docker.internal` in what a container reads from another block. On Linux a container [can't reach other blocks](/docs/help/limits/#linux) yet.

A name that isn't in the file is an error, with the nearest one that is:

```sh
$ doze lint
error[DZ0301]: reference to undeclared app "apy"
   --> doze.hcl:18:12
    |
 18 |   after = [app.apy]
    |            ^^^^^^^ did you mean app.api?
    |
    = no app named "apy" is declared.
  fix: correct it in doze.hcl, then: doze lint
```

## Other names you can read

| Name | What it is |
|---|---|
| `var.password` | The value of [`variable "password"`](/docs/reference/doze-hcl/#variable) |
| `local.region` | A name from [`locals`](/docs/reference/doze-hcl/#locals) |
| `path.root`, `path.dir` | The folder of `doze.hcl`, as a whole path |
| `count.index` | In a block with `count`: which copy this is, from 0 |
| `each.key`, `each.value` | In a block with `for_each`: the entry this copy is for |

## Text

Put a value inside text with `${ }`. Longer text goes between two marker words; with `<<-` the common indent is taken off.

```hcl
app "worker" {
  run = "npm run worker"

  env = {
    TOPIC = "shop.${lower("Orders")}"

    RULES = <<-EOT
      first line
      second line
    EOT
  }
}
```

`$PORT` and `$HOST` aren't these. They're filled in by the shell when a command runs, and by doze in a [`url`](/docs/reference/doze-hcl/#url). To write `${` itself, double the dollar sign: `$${`.

Text can hold a condition too: `"%{ if var.debug }yes%{ else }no%{ endif }"`.

## Operators

| Kind | Written |
|---|---|
| Arithmetic | `+` `-` `*` `/` `%` |
| Comparison | `==` `!=` `<` `<=` `>` `>=` |
| Logic | `&&` `\|\|` `!` |
| Choice | `condition ? "this" : "that"` |
| From every item | `var.people[*].name` |

## Loops

A `for` between square brackets makes a list, and between braces a map.

| Expression | Gives |
|---|---|
| `[for s in ["a", "b"] : upper(s)]` | `["A", "B"]` |
| `[for i, s in ["a", "b"] : "${i}${s}"]` | `["0a", "1b"]` |
| `[for s in ["a", "bb"] : s if strlen(s) > 1]` | `["bb"]` |
| `{for s in ["a", "b"] : s => upper(s)}` | `{ a = "A", b = "B" }` |

To make several blocks, use [`count` or `for_each`](/docs/reference/doze-hcl/#in-every-block).

## Types

For the `type` of a variable:

| Type | Example of a value |
|---|---|
| `string`, `number`, `bool` | `"eu"`, `3`, `true` |
| `list(string)`, `set(string)` | `["a", "b"]`. A set has each value once |
| `map(number)` | `{ orders = 2 }` |
| `object({ name = string, size = optional(number) })` | `{ name = "a" }` |
| `tuple([string, number])` | `["a", 1]` |
| `any` | anything |

`optional()` takes a type and no default.

## Functions

There are 50. In the tables, the example is what to write and the last column what comes back.

### From outside

| Function | What it does | Example | Gives |
|---|---|---|---|
| `env(name, default)` | An environment variable of the shell doze runs in. If it isn't set there, from the `.env` file beside `doze.hcl`; else the default; else empty text, with a warning | `env("STRIPE_KEY", "none")` | `"none"` |
| `env_of(block, …)` | The variables that modules' clients expect, as one map. If two of the modules set the same variable, it's an error | `env_of(module.cloud)` | a map |

Use `merge` to add your own to `env_of`:

```hcl
module aws "cloud" {
  bucket "receipts" {}
}

app "api" {
  run  = "npm run dev"
  port = 3000

  env = merge(env_of(module.cloud), {
    BUCKET = "receipts"
  })
}
```

### Text functions

| Function | What it does | Example | Gives |
|---|---|---|---|
| `upper(text)` | Capitals | `upper("shop")` | `"SHOP"` |
| `lower(text)` | Small letters | `lower("Shop")` | `"shop"` |
| `title(text)` | A capital for each word | `title("fresh bread")` | `"Fresh Bread"` |
| `trimspace(text)` | Takes spaces and line ends off both ends | `trimspace("  bread ")` | `"bread"` |
| `chomp(text)` | Takes line ends off the end | `chomp("bread\n")` | `"bread"` |
| `trim(text, letters)` | Takes these characters off both ends | `trim("--bread--", "-")` | `"bread"` |
| `trimprefix(text, start)` | Takes a beginning off | `trimprefix("v18.1", "v")` | `"18.1"` |
| `trimsuffix(text, end)` | Takes an ending off | `trimsuffix("api.log", ".log")` | `"api"` |
| `replace(text, old, new)` | Replaces every `old` | `replace("a-b-c", "-", "_")` | `"a_b_c"` |
| `split(between, text)` | Text to a list | `split(",", "a,b,c")` | `["a", "b", "c"]` |
| `join(between, list)` | A list to text | `join("-", ["a", "b"])` | `"a-b"` |
| `strlen(text)` | How many characters | `strlen("bread")` | `5` |
| `substr(text, start, length)` | A part. A length of `-1` means to the end | `substr("postgres", 0, 4)` | `"post"` |
| `indent(spaces, text)` | Indents every line but the first | `indent(2, "a\nb")` | `"a\n  b"` |
| `format(pattern, …)` | Fills in a pattern: `%s` text, `%d` a whole number, `%03d` with zeros | `format("%s:%d", "db", 5432)` | `"db:5432"` |
| `formatlist(pattern, list)` | The same for each item | `formatlist("%s.local", ["a", "b"])` | `["a.local", "b.local"]` |
| `regex(pattern, text)` | The first match; with groups, a list of them. No match is an error | `regex("[0-9]+", "postgres-18")` | `"18"` |

### Lists and maps

| Function | What it does | Example | Gives |
|---|---|---|---|
| `length(list)` | How many items. For text use `strlen`; for a map written in place, `length(keys(…))` | `length(["a", "b"])` | `2` |
| `contains(list, value)` | Whether it's in there | `contains(["a", "b"], "b")` | `true` |
| `keys(map)` | The keys, sorted | `keys({ b = 1, a = 2 })` | `["a", "b"]` |
| `values(map)` | The values, in the order of the keys | `values({ b = 1, a = 2 })` | `[2, 1]` |
| `lookup(map, key, default)` | A value, or the default | `lookup({ a = "x" }, "b", "none")` | `"none"` |
| `merge(map, …)` | One map of several. The last one wins | `merge({ a = 1 }, { a = 2 })` | `{ a = 2 }` |
| `distinct(list)` | Each value once | `distinct(["a", "b", "a"])` | `["a", "b"]` |
| `sort(list)` | In order | `sort(["b", "a"])` | `["a", "b"]` |
| `reverse(list)` | Back to front. Lists only | `reverse(["a", "b"])` | `["b", "a"]` |
| `concat(list, …)` | One list after another | `concat(["a"], ["b"])` | `["a", "b"]` |
| `flatten(list)` | Lists inside lists become one | `flatten([["a"], ["b"]])` | `["a", "b"]` |
| `slice(list, from, to)` | A part, without the item at `to` | `slice(["a", "b", "c"], 0, 2)` | `["a", "b"]` |
| `element(list, number)` | One item, counting from 0. Past the end it starts over | `element(["a", "b"], 3)` | `"b"` |
| `coalesce(value, …)` | The first that isn't `null`. Empty text counts as a value | `coalesce(null, "x")` | `"x"` |
| `range(from, to, step)` | Numbers up to, and not including, `to`. With one argument it starts at 0 | `range(3)` | `[0, 1, 2]` |

### Numbers

| Function | What it does | Example | Gives |
|---|---|---|---|
| `abs(number)` | Without its sign | `abs(-3)` | `3` |
| `ceil(number)` | Rounded up | `ceil(1.2)` | `2` |
| `floor(number)` | Rounded down | `floor(1.8)` | `1` |
| `max(number, …)` | The largest | `max(1, 5, 3)` | `5` |
| `min(number, …)` | The smallest | `min(1, 5, 3)` | `1` |
| `parseint(text, base)` | Text to a whole number | `parseint("ff", 16)` | `255` |

### Encoding

| Function | What it does | Example | Gives |
|---|---|---|---|
| `jsonencode(value)` | To JSON | `jsonencode({ a = 1 })` | `"{\"a\":1}"` |
| `jsondecode(text)` | From JSON | `jsondecode("[1, 2]")` | `[1, 2]` |
| `csvdecode(text)` | From CSV, a map for each row by the names in the first | `csvdecode("name\ndb\n")` | `[{ name = "db" }]` |
| `urlencode(text)` | Safe in an address. Use it for passwords in a `url` | `urlencode("p@ss word")` | `"p%40ss%20word"` |

### Changing the type

| Function | What it does | Example | Gives |
|---|---|---|---|
| `tostring(value)` | To text | `tostring(5432)` | `"5432"` |
| `tonumber(value)` | To a number | `tonumber("5432")` | `5432` |
| `tobool(value)` | To true or false | `tobool("true")` | `true` |
| `tolist(value)` | To a list | `tolist(["a"])` | `["a"]` |
| `toset(value)` | To a set, each value once | `toset(["a", "a"])` | `["a"]` |
| `tomap(value)` | To a map | `tomap({ a = "1" })` | `{ a = "1" }` |

### Probes

These four work only in `ready`: `tcp()`, `http(path)`, `log(text)` and `exec(command)`. They're explained under [ready](/docs/reference/doze-hcl/#ready).

### What there isn't

No function reads a file, gives the time or makes a random value. The same file and the same variables always give the same project.

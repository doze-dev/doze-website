---
title: With AI tools
lead: Let a coding agent start your project, read its logs and check its own work, with commands that answer in JSON and never leave it waiting.
---

A coding agent works best when it can try what it wrote. That needs a running project, and a way to see what went wrong. doze has both as plain commands, so any agent that can use a terminal can use them. There's nothing to install for it.

## Tell it, in AGENTS.md

Agents don't know doze from your code. A few lines in `AGENTS.md`, `CLAUDE.md` or your tool's own file save a lot of guessing. Start from this:

```text
## Running the project

The project runs with doze; everything is declared in doze.hcl.

- Start: `doze up`. It returns when everything is ready and leaves
  it running. Don't start servers by hand, and don't add `&`.
- State: `doze status --json`. "asleep" is normal: a block wakes
  when something connects to it.
- When something fails: `doze why <name>`, then
  `doze logs <name> -n 80`. For the run before a crash, add `--run -1`.
- After editing doze.hcl: `doze lint`, then `doze up`.
- After editing code: nothing; apps reload. If in doubt,
  `doze restart <name>`.
- Tests: `doze task test`.
- Database: `echo 'select 1' | doze connect db`.
- The site is http://web.shop.doze, the API http://api.shop.doze.

Ask before `doze reset`: it deletes data. Never run `doze doctor
--fix` or `doze trust`: they need a password.
```

Change the names to yours, and take out what you don't need. A short list that's right is better than a long one.

## Why it works well

**Nothing hangs.** An agent that types `npm run dev` waits for ever, or loses the server in the background. `doze up` starts everything, waits until it's ready, and returns. When there's nobody at the keyboard, doze doesn't ask. A command that needs a yes stops with exit code 9 and says so.

**It can start in any order.** An agent can call the API without checking first that it's up. The call wakes it, and its database too.

**Logs stay.** What a program printed before it crashed is still there for the next command.

## JSON

Add `--json` to nearly any command. The answer always has the same frame:

```sh
$ doze lint --json
{
  "schema": "doze/v1",
  "command": "doze lint",
  "ok": false,
  "error": {
    "code": "config_invalid",
    "message": "reference to undeclared container \"database\"",
    "exit": 5,
    "id": "DZ0301",
    "span": {
      "file": "doze.hcl",
      "line": 8,
      "column": 20
    },
    "notes": [
      "no container named \"database\" is declared"
    ],
    "fix": "correct it in doze.hcl, then: doze lint"
  }
}
```

`ok` says how it went, `data` holds the answer, and `error` says what was wrong, where, and in `fix` what to do next. That last line is often all an agent needs.

| | |
|---|---|
| `doze status --json` | every block, its state, address, memory, and what it depends on |
| `doze why api --json` | why it's in that state, and its last events |
| `doze logs api --json` | the lines it printed, with their times |
| `doze env --json` | the addresses |
| `doze add postgres --json` | the block it wrote, and the variable for your app |
| `doze up --dry-run --json` | what would happen, and nothing done |

`run`, `connect` and `completion` have no JSON, since their output is somebody else's. The `doze containers` commands use `-o json`. `DOZE_JSON=1` in the environment turns it on for all.

## Exit codes

| Code | Meaning | What an agent should do |
|---|---|---|
| 0 | done | go on |
| 1 | it failed | read `error`, then `doze logs` |
| 2 | the command was typed wrong | `doze help <command>` |
| 4 | no block of that name | `doze status` lists them |
| 5 | `doze.hcl` is wrong | go to the line in `span` |
| 6 | no `doze.hcl` here | go to the project's folder |
| 7 | the project isn't up | `doze up` |
| 8 | not ready in time | `doze why`, `doze logs` |
| 9 | it needs a yes | ask you |
| 10 | something about this computer | ask you |
| 11 | some of it couldn't be done | read which |

`run` and `connect` end with the code of the command they ran.

## Let it write doze.hcl

Agents have seen little `doze.hcl`, and will guess names from Terraform or Compose. Three things keep them right:

1. `doze lint` after each edit. It's instant, starts nothing, and names the line.
2. `doze add <what>` for databases and brokers. The block it writes is known to work.
3. The [doze.hcl reference](/docs/reference/doze-hcl/), when it can read the web. For the two modules, `doze modules docs aws` and `doze modules docs kafka` print every setting in the terminal.

Then read the change yourself, as with any code. The file runs commands on your computer.

## Several agents at once

Give each its own folder with `git worktree`, and each folder its own project name. Then each has its own database, and none can empty another's. [The same project twice](/docs/guides/several-projects/#the-same-project-twice) shows how. What an agent isn't using at the moment sleeps, so a few of them fit on one laptop.

## What to keep for yourself

- **`doze reset`** deletes data. It asks first, but `-y` answers, and an agent may add it. If your tool has a list of commands to ask about, put `doze reset` on it.
- **Secrets.** An agent that can read your files can read `.env`. Values marked [`sensitive`](/docs/guides/env-and-secrets/#variables-with-a-type) aren't shown in what doze prints, except by `doze output <name>`, and programs still get them. Use test keys.
- **A sandbox.** If your tool shuts the agent off from the network or from your home folder, doze's commands can't reach doze, which runs outside. Allow connections to this computer, and access to `~/.doze`.

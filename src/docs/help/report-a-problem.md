---
title: Report a problem
lead: What to send, where to send it, and how to see that nothing private is in it.
---

A look at [When something's wrong](/docs/help/problems/) may save you the trouble. If it's doze's fault, or you can't tell, please report it.

## Make a report

In the project where it happened, soon after it happened:

```sh
doze bug
```

This writes a file and says where it is: `~/.doze/reports/doze-bug-` and a number. It sends nothing.

| It has | It doesn't have |
|---|---|
| The version of doze, your system, and how doze was installed | Values of variables, passwords or `env` |
| The kinds, names, versions and ports of your blocks | The rest of your `doze.hcl` |
| The releases in `doze.lock` | Your code |
| The last 40 lines of doze's own log for this project | What your programs printed |

It's plain text. Read it before you send it: the names of your blocks and of folders can be in it, and you may want to change those.

## Send it

1. Open [a new issue](https://github.com/doze-dev/doze/issues/new).
2. Say what you did, what you expected, and what happened.
3. Attach the file.

These help too, when they fit:

| The problem | Add |
|---|---|
| A service doesn't start | `doze logs` and its name. Look for secrets first: that's your program's own output |
| Something won't sleep, or won't wake | `doze why` and its name |
| Names, https or ports | `doze doctor` |
| Containers | `doze containers doctor` |
| A mistake in how `doze.hcl` is read | The smallest file that shows it |

If you use only one of the tools without doze, its own project is the better place: [the container engine](https://github.com/doze-dev/doze-containers/issues), [the broker](https://github.com/doze-dev/doze-broker/issues), [the AWS APIs](https://github.com/doze-dev/doze-cloud/issues). If you're not sure, use the first one and we'll move it.

## A security problem

> Don't open a public issue for it.

Use [a private report](https://github.com/doze-dev/doze/security/advisories/new), which only we can read. The [security page](/security/) says what counts and what happens next.

## Something these pages have wrong

That's a problem too. An issue with the page's address and the sentence is enough.

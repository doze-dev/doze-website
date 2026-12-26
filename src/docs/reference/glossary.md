---
title: Words we use
lead: The words in the app, the commands and these pages, each in a sentence or two.
---

## States

What `doze status` and the app say about a service, with the mark beside it.

| | State | What it means |
|---|---|---|
| ● | awake | It's running, and something used it lately |
| ◐ | dozing | It's running, and has been quiet for a while. It sleeps when its time is up |
| ◌ | waking | It's starting, because something asked for it |
| · | asleep | It isn't running. Its data is kept, and the next connection wakes it |
| ✗ | crashing | It ends soon after it starts. doze tries again, a few times |
| ✗ | failed | doze stopped trying and waits for you. `doze restart` and its name tries again |
| ! | tainted | The last change inside it didn't finish, so it may not be what `doze.hcl` says. `doze sync` tries again |
| ○ | off | You turned it off. Nothing wakes it until you turn it on |
| ⊘ | paused | `enabled = false` in `doze.hcl` |

For a shared container there are a few more:

| | State | What it means |
|---|---|---|
| ◌ | restarting | doze is starting the shared containers again. Nothing to do |
| ◌ | waiting | It starts empty. Connections wait until each project has stopped the apps that used the old data |
| ✗ | refused | The project runs without it: others use it with different settings, or it couldn't be had |
| ? | unknown | doze can't tell right now. Wake it and it looks again |

And for tasks, and a whole project:

| | State | What it means |
|---|---|---|
| ◌ | running | The task is running |
| ✓ | done | It ran, and there's no reason to run it again |
| ▸ | not run | It hasn't run yet |
| · | stopped | The whole project is down |

## Words

| Word | What it means |
|---|---|
| address | Where a client connects: a host and a port, `db.shop.doze:5432` |
| app | A program of your own, run by its own command. An `app` block in `doze.hcl`. "The app" is doze's window |
| block | One part of `doze.hcl`: a kind, a name and what's between the braces |
| calls | A reference in `doze.hcl` from one block to another. The lines on the map |
| certificate authority | What makes the certificates for `https://` names. doze's is made on your computer and trusted only there |
| console | A module's or a service's own web page |
| container | A program with everything it needs, started from an image |
| container engine | The part of doze that runs containers. It understands the `docker` command too |
| daemon | doze's background program. Each project that's up has one. It holds the addresses, and starts and stops what's behind them |
| domain | A host name of your own that an app answers at, such as `dev.acme.com` |
| down | The project isn't up: doze listens for nothing and nothing in it runs |
| front door | doze on ports 80 and 443, which takes a name in a browser to the right app |
| home | doze's folder, `~/.doze`. In the app, the first page |
| image | What a container is made from, such as `postgres:18` |
| lock file | `doze.lock`: exactly which releases of modules the project uses |
| module | A program made for doze that a project can use as a block. There are two, `kafka` and `aws` |
| mount | A folder of your computer that a container can see |
| name | A block's own host name: `api.shop.doze` is the block `api` in the project `shop` |
| output | A value from `doze.hcl` that `doze output` prints |
| pin | Keep something awake, however long it's unused |
| project | Your folder with a `doze.hcl`, and what runs from it |
| ready | A program that has started and can do its work |
| registry | Where modules come from. For images, a place such as Docker Hub |
| reset | Delete a service's data, so it starts fresh |
| run | One time that a service was started, until it stopped. In the app also what you chose to start |
| service | In `doze status`, anything the project runs. In `doze.hcl`, the block for a program that isn't yours and has no image |
| shared | One container used by several projects |
| stack | The word in the app and the commands for a project. `stack = "shop"` is its name |
| switch | On while a service is up or on its way. Flip it to wake or sleep |
| sync | Change what's inside a running module, such as its topics, to match `doze.hcl` |
| task | A command that runs to its end, such as a migration |
| up | doze listens for everything in the project, and starts each part when it's needed |
| virtual machine | On a Mac, the small Linux in which containers run. It sleeps too |
| volume | A named place for a container's data, which stays when the container goes |
| wake | Start something that's asleep, by using it or with `doze wake` |

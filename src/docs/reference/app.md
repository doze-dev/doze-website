---
title: The app
lead: Every screen of the doze app, what it shows, and every key. For a first walk through it, see A tour of the app.
---

The app shows the projects on your computer and lets you act on them. Everything it does is also a [command](/docs/reference/commands/). Closing its window or quitting it leaves your projects running.

In the app and the commands, a **stack** is one project: everything in one `doze.hcl`.

Press `?` in the app for the keys of the page you're on.

## Opening it

| Do this | And it opens |
|---|---|
| Start Doze from your applications, or type `doze` | on the page you had |
| `doze open`, in a project | on that project |
| `doze open --show db` | on that service |
| Drop a folder on the window, or press ⌘O | that folder's project, or a page that helps you write its `doze.hcl` |
| Follow a link | the page it names, as below |

There's one window. Opening doze again brings that window forward. On a Mac doze also sits in the menu bar, with or without a window.

| Link | Page |
|---|---|
| `doze://shop` | The project `shop` |
| `doze://shop/db` | Its service `db` |
| `doze://open?dir=/path&show=db` | The project in a folder, at a service. `show` can be left out |
| `doze://library` | Home |
| `doze://settings`, and `/general`, `/machine`, `/about`, `/updates` after it | Settings |

## Around every page

- **At the top**: Home, a tab for each project, and the bell. A tab has a mark when something in it needs you.
- **At the bottom**: the memory and processor the app itself uses, the state of the container engine, how many containers run, and which engine the `docker` command talks to.

## Home

Home has two tabs, Home and [Containers](#containers).

| Part | What it shows |
|---|---|
| The tiles | What's running and what it uses, what's asleep, what woke today, hour by hour, and the containers |
| Needs you | What is broken or worth doing, with the fix as a button. The five most important |
| The projects | A card each: its services and their states, memory, connections, the last thing that happened |
| Also on this machine | Other doze programs that run |
| Recent | The last things that happened, over all projects |

A card's ⋯ menu has Sleep everything, Restart, Start everything, Choose what starts…, Edit doze.hcl, Show in Finder and Remove from doze…. Removing stops the project and takes it off the list; every file stays.

The first time, Home shows three ways to begin (open a project, make a new one, run a container) and a checklist for your computer.

## A folder without doze.hcl

Open one and the app shows what it found there, and three ways on: set it up from what's in the folder (`doze init`), add one thing (the [recipes](/recipes/) open in your browser, with blocks to copy), or start with an empty file. Nothing starts until you say so.

## A project

At the top: its name and folder, how long it has been up, the button for its `doze.hcl`, All logs, the switch for the whole project, and the moon, which puts everything to sleep.

| View | What it's for |
|---|---|
| Tiles | A tile for each service: state, memory, address and switch |
| List | The same in lines, in three heights |
| Map | Who calls whom. Drag, zoom and search; on a big one, show only a card's neighbours or only what's in trouble |
| Grid | Each service against what it needs. Point at a cell for the line of `doze.hcl` that says so |
| Setup | `doze.hcl` as it is on disk, to read |

A band across the page tells you when something is off: `doze.hcl` changed or has a mistake, doze's background program doesn't answer or is an older one, a domain isn't set up, or an action failed, with what doze printed.

A project that's down shows what would start, with two ways: up as last time, or choose.

## One service

At the top: its state, its switch, Restart, Sleep, Wake, Pin awake and Open. For one that keeps crashing: Try now and Stop trying.

| Tab | What's in it |
|---|---|
| Overview | Its address and variables, each with Copy; code to connect from several languages; why it's awake; what it needs; what happened in this run; memory, processor and connections over time |
| Logs | Its [logs](#logs) |
| A module's own | Topics, groups, buckets and so on: see [A module's console](#a-modules-console) |

If it failed, the Overview starts with the last thing it printed. If its port is taken, it names the program that has it, and offers to stop that one or to change the port.

A **task** has its command, a Run button, its output, and every run that's kept.

## Logs

One service, or a whole project with the lines of all in order. You can filter by words or by a `/pattern/`, choose the least important level to show, step from run to run, show times as clock or as "2m ago", and pick lines to copy. All logs adds a list to show or hide services, and "doze itself". Up to 100,000 lines are kept in the window.

## A module's console

`kafka` and `aws` add tabs here: tables you can sort and filter, folders that load as you open them, live streams, and a viewer for a message or a file. Looking doesn't wake the module. Each module also has a full web console, which Open brings up in your browser: see [kafka](/docs/kafka/overview/) and [aws](/docs/aws/overview/).

## Containers

Every container on doze's engine: the ones in your projects, the ones you started with `docker`, and Compose projects.

| Tab | What's in it |
|---|---|
| Containers | Grouped by project. Filter by state, sort by name, memory or age. A Compose project has Start all, Stop all, Restart all and Remove. A removed container can be brought back for a moment with Undo |
| Images | Their size, who uses them, and Clean up |
| Volumes | Their size, who uses them, and Remove…, which asks you to type the name |
| Engine | The [engine's settings](/docs/reference/settings/#the-container-engine), disk, the checks and its log |

A container's own page has five tabs:

| Tab | What's in it |
|---|---|
| Overview | Charts, its addresses, how it was started, and its last output. Secret values are hidden until you ask |
| Logs | Its output |
| Files | What's inside it. Read, preview and save to Downloads |
| Shell | A terminal in it |
| Inspect | Everything, as JSON |

A [shared](/docs/idea/sharing/) container has Overview, with who uses it, Activity and Logs. Its Reset… and Delete… act for every project that uses it.

## Settings

| Part | What's in it |
|---|---|
| General | Light or dark, the height of rows, opening at login, and opening on the page you had |
| Machine | What `doze doctor` checks, with a Fix for each, and what was left behind by projects that are gone |
| About | The version, and whether there's a newer one |

Each setting is in [Settings](/docs/reference/settings/#the-app). None of them changes a project; that's what `doze.hcl` is for.

## Find and do: ⌘K

⌘K finds any project, service or container and does something with it. Type what you mean:

| Type | For |
|---|---|
| `api` | The service `api` and what you can do with it |
| `api restart`, or `restart api` | That |
| `api timeout` | "timeout" in the logs of `api` |
| `5432` | Whatever has that port |

The words it knows are sleep, wake, restart, pin, unpin, reset, off, on, logs, copy, open, run, up and down, and some others for the same: start, stop, kill, reboot, url, browse, log and tail.

| For | It has |
|---|---|
| A service | Open, its logs, sleep, wake, restart, put it in this run or take it out, pin, open in the browser, copy its URL, its connection string, its variable or the client's command, reset |
| A task | Open, its logs, run |
| A project | Sleep or wake everything, restart, down, up as last time, up everything, choose what starts, all logs, edit `doze.hcl`, show in Finder, open a terminal there, remove from doze, copy the command that brings it up |
| A container | Open, its logs, a shell in it, wake, sleep, copy its address, remove |
| The app | Home, settings, new or open project, set up this Mac, clean up, light or dark, row height, open at login, check for updates |

## Needs you: the bell

| Red: something is broken | Yellow: worth doing |
|---|---|
| A service crashes, keeps failing, won't start or isn't ready in time | `doze.hcl` changed, has a mistake or is gone |
| A service has been waking for minutes and prints nothing | A container would start without data it had |
| A task failed | Something on this computer isn't set up: names, https, your own domains |
| A port is held by another program | Processes or data are left from projects that are gone |
| A project stopped without being asked, or an Up failed | `docker` talks to another engine, or there are images to clean |
| A module says that something in it is wrong | A module has a warning |

Each has its fix as a button, and Not now puts it away until what it says changes.

Notifications come only for the serious ones: a crash, a service doze gave up on, one that isn't ready in time or is stuck waking, and a failed task. Once each, and not for what you're already looking at.

## The menu bar

On a Mac, click the bat. It has a mark when something is broken. The menu has:

1. what needs you, up to three things, each with its fix
2. a line for each project: open it, bring it up, open its page, act on each service, logs, sleep everything, restart, take it down
3. containers and the engine
4. Open doze ⌘⇧D (while the menu is open), Search or do…, Settings…, Check for Updates… and Quit

## Questions it asks

doze asks before it sleeps or restarts something that's in use, turns something off, or removes something. For a reset you type the name. A step that needs your password shows you the script first, then its output.

## Every key

Letters work when you're not typing in a field. A row with no key is in a menu or in ⌘K.

### Everywhere

| Key | Command | What it does |
|---|---|---|
| ⌘K | Search or do… | Find a thing or do something with it |
| ?, ⌘/ | Keys and words | The keys of this page, and words explained |
| Esc | Close | The palette, the sheet, the selection |
| ⌘0 | Home | Home or Containers, whichever was last |
| ⇧⌘S | Home tab | Every project, and a few containers |
| ⇧⌘C | Containers tab | Every container, the engine, images, volumes |
| ⌘O | Open folder… | A project's folder |
| ⌘L, ⇧L | All logs | The project's merged logs |
| ⌘, | Settings… | The settings |
| ⌘[ | Back | The page before |
| ⌘] | Forward | The page after |
| 1 | Tiles | The project as tiles |
| 2 | List | The project as a list |
| 3 | Map | Who calls whom |
| 4 | Grid | Services by what they use |
| 5 | Show setup | The project's doze.hcl as written |
| ⇧⌘L | Dark, light or system | Changes the colours |
| ⌘W | Close the window | doze stays in the menu bar |
| ⌘Q | Quit doze | Projects keep running |
| ⌘N | New stack… | Pick a folder; doze writes its doze.hcl |
| ⇧⌘M | Recent messages | The last twenty things said |
|  | Restart the stack | Down, then up as last time |
|  | Stop the stack | Every service stops; data stays |
|  | Remove the stack from doze… | It stops; every file stays |
| ⌘E | Edit doze.hcl | In your editor |
| ⇧⌘N | Needs you | What is broken or worth doing |
| ⌘1 to ⌘9 | A project's tab | By its place at the top |
|  | About doze | The version, a newer doze |
|  | Check for Updates… | A newer doze |
| ⌘H | Hide doze | Its window goes away |
| ⌥⌘H | Hide Others | Every other program's windows go away |
|  | Show All | All windows come back |
| ⌘M | Minimize | The window goes to the Dock |
|  | Zoom | The window fills the screen |
| ⌃⌘F | Enter Full Screen | The window gets a screen of its own |
|  | doze Docs | In the browser |
|  | Row density | Compact, cosy, roomy |

### On the map

| Key | Command | What it does |
|---|---|---|
| /, ⌘F | Find a card | Jump to it |
| 0 | Fit the map | All of it in view |
| =, ⌘= | Zoom in | Closer |
| -, ⌘- | Zoom out | Further |
| ⇧0 | Actual size | One to one |
| M | Overview on or off | The minimap |
| ⇧L | Every line or on demand | On a large map: show all calls. On a small one: all logs |
| ⇧H | Neighbourhood | Only the selected card and what it calls. Press again to go further out |
| ⇧T | Only trouble | What is in trouble and the paths between |
| ↑, K | Card above | The nearest |
| ↓, J | Card below | The nearest |
| ←, H | Card left | The nearest |
| →, L | Card right | The nearest |
| Return | Open the card | Its page |

### In a list that opens over the page

| Key | Command | What it does |
|---|---|---|
| Return | Choose | The highlighted row |
| ↓ | Next row | Down the list |
| ↑ | Row above | Up the list |

### On a project, tiles and list

| Key | Command | What it does |
|---|---|---|
| W | Wake | The service selected |
| S | Sleep | The service selected (asks when in use); none selected, every one |
| R | Restart | The selected one; a task runs |
| P | Pin awake | The selected one stays up |
|  | Try again | A start that failed |
|  | Dismiss the failure | Put the message away |
| L | Its logs | The selected service's |
| ↑, K | Service above | Moves the selection |
| ↓, J | Service below | Moves the selection |
| ← | Tile left | Moves the selection |
| → | Tile right | Moves the selection |
| / | Filter | The services |
| Y | Copy the address | Of the one selected |
| Return | Open the service | Its page |
| Space | Wake or sleep | Its switch |
| U | Up as last time | A stopped project |
| C | Choose what starts… | A stopped project |

### In a question

| Key | Command | What it does |
|---|---|---|
| →, Tab | Next button | To the right |
| ←, ⇧Tab | Button before | To the left |
| Return | Press it | The highlighted button |
| Y | Yes | Answers a question about a restart |
| N | No | Answers a question about a restart |
| Esc | Cancel | Nothing is done |

### In Choose what starts

| Key | Command | What it does |
|---|---|---|
| ↓, J | Line below | Down the list |
| ↑, K | Line above | Up the list |
| Space | Tick | This line |
| Return | Start | What is ticked, or the first way out |
| E | Everything | Start every one |
| A | Anyway | Start as asked, whatever is in the way |

### On a folder without doze.hcl

| Key | Command | What it does |
|---|---|---|
| →, ↓ | Next way | The next of the three |
| ←, ↑ | Way before | The one before |
| Return | Choose it | Write doze.hcl that way |
| 1 | Set it up from this repo | What `doze init` does |
| 2 | Add one thing | Opens the [recipes](/recipes/) in your browser |
| 3 | Start with an empty file | A starter doze.hcl |

### On the grid

| Key | Command | What it does |
|---|---|---|
| L | Its logs | The row's service's |
| ↑, K | Cell above | Moves the selection |
| ↓, J | Cell below | Moves the selection |
| ← | Cell left | Moves the selection |
| → | Cell right | Moves the selection |
| Return | Open what the cell names | The service that this row needs |
| O | Open the row | The service on the left |
| / | Filter rows | The services |

### In ⌘K

| Key | Command | What it does |
|---|---|---|
| Tab | Into it | A project's or a service's commands |
| ⇧Tab | Step out | From a service to its project, then to everything |
| Delete | Step out | From a service to its project, then to everything |
| ⌘Return | Its first action | Copy, open, sleep… |

### In Needs you

| Key | Command | What it does |
|---|---|---|
| ↓, J | Next item | Moves the selection |
| ↑, K | Item above | Moves the selection |
| Return | First fix | The highlighted item's |
| ⌘Return | Show | The page that explains it |
| N | Not now | Until what it says changes |

### In Settings

| Key | Command | What it does |
|---|---|---|
| ↑, K | Part above | General, Machine, About |
| ↓, J | Part below | General, Machine, About |
| C | Copy report | The machine's, with the fixes |

### On Home

| Key | Command | What it does |
|---|---|---|
| Return | Open the stack | Its page |
| ↑, K | Stack above | Moves the selection |
| ↓, J | Stack below | Moves the selection |
| Space | Up or down | The project's switch |
| S | Sleep everything | In the project selected; doze stays up for it |
| Delete | Remove from doze… | Stops it; every file stays |

### On Containers

| Key | Command | What it does |
|---|---|---|
| ↑, K | Container above | Moves the selection |
| ↓, J | Container below | Moves the selection |
| / | Filter | The containers |
| Return | Open the container | Its page |
| Space | Start or stop | Its switch |
| Z, S | Sleep now | The selected or open container; a connection wakes it |
| L | Its logs | The selected container's |
| Y | Copy the address | Of the one selected |
| O | Open in the browser | The selected container's address; any other is copied |
| R | Restart it | The selected container, when it is awake |
| Delete | Remove it… | The selected container, with a moment to undo |

### In a container's shell

| Key | Command | What it does |
|---|---|---|
| ⌘C | Copy | The selection |
| ⌘V | Paste | Into the shell |
| ⌘K | Clear | The scrollback, and the screen above the prompt |
| Esc | Escape | Goes to the program in the shell |

### On a service or a task

| Key | Command | What it does |
|---|---|---|
| R | Restart / try now | A crashing one is tried now. A task runs |
| S | Sleep / stop trying | Stops trying a crashing one |
| W | Wake | Start it now |
| P | Pin awake | Keep it up however long it's unused |
| O | Open in browser | Its address |
| Y | Copy address | The URL or name and port |
| L | Logs | This service's logs |
| Return | Run the task | Now |
| Tab | Next tab | Overview, logs, console |
| ⇧Tab | Tab before | The other way round |

### In logs

| Key | Command | What it does |
|---|---|---|
| / | Filter the lines | By words, or by `/a pattern/` |
| 1 | Debug and up | Every line |
| 2 | Info and up | The default |
| 3 | Warnings and up | Warnings and errors |
| 4 | Errors only | Errors only |
| C | Copy the lines | As shown, with their times |
| T | Relative or clock | How times are shown |
| Space | Pause or follow | Whether new lines scroll into view |
| [ | Run before | Step back a run |
| ] | Run after | Step forward a run |
| F | Find or filter | Keep every line and step through the matches |
| N | Next match | Down |
| ⇧N | Match before | Up |
| G, Home | To the top | The oldest line kept |
| ⇧G, End | To the end | And follow |

### In a module's console

| Key | Command | What it does |
|---|---|---|
| / | Filter the table | Rows with these words |
| ] | Next table | The next tab |
| [ | Table before | The tab before |
| ↓, J | Row below | Select |
| ↑, K | Row above | Up the list |
| → | Open the folder | In a tree |
| ← | Close the folder | Or go to the one above it |
| Return | Open the leaf | In the value viewer |

In a module's console, an action has a letter of its own, shown beside it.

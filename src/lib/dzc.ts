// `dzc top`, drawn in HTML: the engine's terminal view with its own words, marks and colours (crates/doze-containers-tui
// of doze-dev/doze: draw_home, draw_logs, draw_screens), on containers made up for the picture. It is a drawing, so it
// may be tidier than a terminal; it may not say or do anything the view does not. So the four on
// one compose network sleep and wake together, as the engine has them do (crates/doze-containers ARCHITECTURE.md).
// Addresses are the published ports: with the engine alone, nothing resolves its .doze names. The VM stays warm for half an
// hour after the last container sleeps, so its figure does not fall in the scene.
export type State = "awake" | "asleep" | "waking";
export type Box = { name: string; group: string; image: string; at: string; port: number; mb: number; cpu: number; state: State; since: string; why?: string };

const shop = "market · compose";
const own = "on their own";
export const boxes = (): Box[] => [
  { name: "market-web", group: shop, image: "nginx:1.29", at: "localhost:8088", port: 80, mb: 9, cpu: 0.4, state: "awake", since: "12m" },
  { name: "market-api", group: shop, image: "market/api:3", at: "localhost:8080", port: 8080, mb: 58, cpu: 6.2, state: "awake", since: "12m" },
  { name: "market-db", group: shop, image: "postgres:18", at: "localhost:5432", port: 5432, mb: 64, cpu: 2.1, state: "awake", since: "12m" },
  { name: "market-cache", group: shop, image: "valkey/valkey:9", at: "localhost:6379", port: 6379, mb: 7, cpu: 0.6, state: "awake", since: "12m" },
  { name: "mail", group: own, image: "axllent/mailpit", at: "localhost:8025", port: 8025, mb: 16, cpu: 0, state: "asleep", since: "2h5m" },
  { name: "recipes-db", group: own, image: "mariadb:11.8", at: "localhost:3306", port: 3306, mb: 92, cpu: 0, state: "asleep", since: "1d" },
  { name: "search", group: own, image: "getmeili/meilisearch", at: "localhost:7700", port: 7700, mb: 41, cpu: 0, state: "asleep", since: "3d" },
];

const s = (cls: string, text: string) => `<span class="${cls}">${text}</span>`;
const mark: Record<State, string> = { awake: s("g", "●"), asleep: s("b", "·"), waking: s("y", "◌") };
const word: Record<State, string> = { awake: s("g", "awake"), asleep: s("b", "asleep"), waking: s("y", "waking") };
const keys = (list: string) => `<div class="keys">${list.split("  ").map((k) => { const [key, ...rest] = k.split(" "); return `<span>${s("v", key)} ${rest.join(" ")}</span>`; }).join("")}</div>`;
const total = (list: Box[]) => list.reduce((n, b) => n + b.mb, 0);
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

// A graph's bars: a walk that depends only on the container and the moment, so the server and the browser agree.
function bars(seed: number, at: number, low: number, n = 34): string {
  return Array.from({ length: n }, (_, i) => {
    const t = at + i;
    const v = (Math.sin(t * 0.55 + seed) + Math.sin(t * 0.21 + seed * 3) + 2) / 4;
    return `<i style="height:${Math.round(low + v * (100 - low))}%"></i>`;
  }).join("");
}

/** The first screen: what sleeping gives back, the list, and the selected container beside it. */
export function home(list: Box[], chosen: string, tick = 0): string {
  const awake = list.filter((b) => b.state !== "asleep");
  const asleep = list.filter((b) => b.state === "asleep");
  const held = total(awake);
  const back = total(asleep);
  const c = list.find((b) => b.name === chosen) ?? list[0];
  const seed = list.indexOf(c) + 1;
  const groups = [...new Set(list.map((b) => b.group))];
  const rows = groups.map((g) => `<div class="group">${g}</div>${list.filter((b) => b.group === g).map((b) => `
    <div class="row${b === c ? " on" : ""}${b.state === "asleep" ? " off" : ""}"><span>${mark[b.state]} <b>${b.name}</b></span><span>${word[b.state]}</span><span class="n">${b.state === "asleep" ? `[${b.mb} MB]` : b.state === "waking" ? "-" : `${b.mb} MB`}</span>
    <span class="m two">${b.image} · ${s("c", b.at)}</span><span class="n m">${b.since}</span></div>`).join("")}`).join("");
  const facts = c.state === "awake" ? `
    <div class="graphs">
      <div><span>Memory  <b>${c.mb} MB</b></span><div class="bars">${bars(seed, tick, 62)}</div></div>
      <div><span>CPU  <b>${c.cpu.toFixed(1)}%</b></span><div class="bars">${bars(seed + 5, tick, 6)}</div></div>
      <div><span>Net  <b>↓ 3.0 KB/s ↑ 1.2 KB/s</b></span><div class="bars">${bars(seed + 9, tick, 10)}</div></div>
      <div><span>Processes  <b>7</b></span><div class="bars">${bars(1, 0, 88)}</div></div>
    </div>` : "";
  const said = c.state === "awake" ? `Awake for ${c.since}.` : c.state === "waking" ? "Waking for a connection." : `Fell asleep ${c.since} ago. A connection to its address wakes it.`;
  return `
  <div class="bar"><span>${s("pill", "dzc")} ${s("g", "● awake")} · VM 252 MB</span><span class="m">0.1.11</span></div>
  <div class="counts">${[awake.length && `${awake.length} awake`, asleep.length && `${asleep.length} asleep`].filter(Boolean).join(" · ")}<span>memory ${held} MB</span><span class="wide">disk 4.7 GB (1.3 GB reclaimable)</span></div>
  <div class="panel saved"><div class="bar"><span><b>${back} MB</b> given back by ${many(asleep.length, "sleeping container")}</span>${held ? s("g", `● ${held} MB held`) : ""}</div><div class="meter"><i style="width:${(held / (held + back)) * 100}%"></i></div></div>
  <div class="both">
    <div class="panel list"><h4>Containers <em>${list.length}</em></h4>${rows}</div>
    <div class="panel about"><h4>${c.name} <em>${mark[c.state]} ${word[c.state]} ${c.since}</em></h4>
      <p class="m">${c.image}${c.group === shop ? " · compose project market" : ""}</p><p>${said}</p>${facts}
      <dl><dt>address</dt><dd class="c">${c.at}</dd><dt>published</dt><dd>${c.at} → ${c.port}</dd><dt>sleeps</dt><dd>after 5m idle</dd><dt>image</dt><dd>${c.image}</dd></dl>
    </div>
  </div>
  ${keys("⏎ how to connect  l logs  s shell  d details  z sleep  x stop  / filter  ? keys  q quit")}`;
}

const lines = [
  ["09:41:02", "GET /products?shelf=bakery 200 6ms"],
  ["09:41:02", "GET /products/BAK-CRO/image 200 2ms"],
  ["09:41:05", "GET /baskets/88 200 3ms"],
  ["09:41:09", "POST /baskets/88/items 201 8ms"],
  ["09:41:15", "POST /orders 201 34ms"],
  ["09:41:15", "order A-1042 placed: 2 × All-butter croissants, 1 × Oat milk"],
  ["09:41:16", "GET /orders/A-1042 200 4ms"],
  ["09:41:21", "WARN  payments answered slowly: 1.2s"],
  ["09:41:22", "order A-1042 paid"],
  ["09:41:30", "GET /products?shelf=fruit 200 5ms"],
  ["09:41:33", "GET /products/FRU-MAN/image 200 2ms"],
  ["09:41:41", "POST /baskets/91/items 201 7ms"],
  ["09:41:48", "GET /healthz 200 1ms"],
];
export function logs(): string {
  return `<div class="bar"><span>${s("pill", "dzc")} › market-api › logs</span><span>${s("g", "● awake")} · following · 214 lines kept</span></div>
  <div class="lines">${lines.map(([t, l]) => `<div>${s("m", t)} ${l.startsWith("WARN") ? s("o", l) : l.replace(/ (20\d) /, (_, n) => ` ${s("g", n)} `)}</div>`).join("")}<div class="cursor">▏</div></div>
  ${keys("f follow off  / search  w wrap  s save to file  g top  G bottom  esc back")}`;
}

export function disk(): string {
  const rows: [string, number, number, string, string][] = [["images", 34, 26, "2.5 GB", "1.1 GB unused"], ["volumes", 28, 5, "1.4 GB", "212 MB unused"], ["containers", 9, 0, "380 MB", ""], ["build cache", 10, 0, "410 MB", ""], ["logs", 1, 0, "24 MB", ""]];
  return `<div class="bar"><span>${s("pill", "dzc")} › disk</span><span>4.7 GB in use · 1.3 GB reclaimable</span></div>
  <div class="disk">${rows.map(([n, a, b, size, free]) => `<span>${n}</span><span class="track"><i style="width:${a}%"></i><i class="ghost" style="width:${b}%"></i></span><span class="n">${size}</span><span class="o">${free}</span>`).join("")}</div>
  <p>Clean would remove 2 images, 1.1 GB. Volumes are kept.</p><p class="m">  node:20 680 MB · postgres:16 438 MB</p>
  ${keys("c clean these  v include volumes  : go to  esc back")}`;
}

export function images(): string {
  const rows = [["nginx:1.29", "192 MB", "12 minutes ago", "market-web"], ["market/api:3", "84 MB", "12 minutes ago", "market-api"], ["postgres:18", "446 MB", "2 days ago", "market-db"], ["valkey/valkey:9", "118 MB", "2 days ago", "market-cache"], ["axllent/mailpit", "31 MB", "2 days ago", "mail"], ["mariadb:11.8", "330 MB", "6 days ago", "recipes-db"], ["getmeili/meilisearch", "164 MB", "9 days ago", "search"], ["node:20", "680 MB", "23 days ago", "nothing"], ["postgres:16", "438 MB", "23 days ago", "nothing"]];
  return `<div class="bar"><span>${s("pill", "dzc")} › images</span><span>9 images · 2.5 GB · 1.1 GB used by nothing</span></div>
  <div class="table"><span class="m">IMAGE</span><span class="m">SIZE</span><span class="m">PULLED</span><span class="m">USED BY</span>${rows.map(([a, b, c, d]) => `<b>${a}</b><span>${b}</span><span class="m">${c}</span><span class="${d === "nothing" ? "o" : "g"}">${d}</span>`).join("")}</div>
  ${keys("⏎ its container  ⌫ remove  / filter  : go to  esc back")}`;
}
export const views = { home: () => home(boxes(), "market-api"), logs, disk, images };

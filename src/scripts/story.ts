// The story on the home page, as a function of time: draw(t) shows moment t, so jumping, pausing and testing are the same
// thing. It is drawn, not recorded: the order of events and the memory are the example shop's, the pace is slower.
export const chapters = [0, 4200, 11600, 18200];
export const END = 27600;

// When each part is knocked on, when it is up, and when it sleeps again.
const parts: Record<string, { mb: number; knock: number; up: number; rest: number }> = {
  storefront: { mb: 5, knock: 5700, up: 6100, rest: 22400 },
  gateway: { mb: 20, knock: 6600, up: 7000, rest: 22700 },
  catalog: { mb: 21, knock: 7500, up: 7900, rest: 23000 },
  aws: { mb: 9, knock: 8400, up: 8800, rest: 23600 },
  postgres: { mb: 64, knock: 8400, up: 8900, rest: 23600 },
  identity: { mb: 17, knock: 13900, up: 14300, rest: 23000 },
  orders: { mb: 39, knock: 13900, up: 14300, rest: 23000 },
  kafka: { mb: 10, knock: 14800, up: 15200, rest: 23600 },
};
// When a request runs along each line.
const calls: Record<string, number[]> = {
  "storefront-gateway": [6100, 12900], "gateway-catalog": [7000], "gateway-identity": [13400], "gateway-orders": [13400],
  "catalog-aws": [7900], "catalog-postgres": [7900], "identity-postgres": [14300], "orders-postgres": [14300], "orders-kafka": [14300],
};
const TRIP = 500, QUIET = 19300, SLEEP = 22300;
const [SHOP, PRESS, PLACED, CLOSED] = [9400, 12800, 15600, 19000];

const part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const ease = (x: number) => x * x * (3 - 2 * x);

export function story(root: HTMLElement) {
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const graph = $<HTMLElement>("[data-graph]"), svg = $<SVGSVGElement>("[data-lines]");
  const cards = Object.fromEntries(Object.keys(parts).map((n) => [n, $<HTMLElement>(`[data-part="${n}"]`)]));
  const says = Object.fromEntries(Object.keys(parts).map((n) => [n, cards[n].querySelector<HTMLElement>("[data-say]")!]));
  const lines = Object.keys(calls).map((id) => ({ id, still: $<SVGPathElement>(`[data-line="${id}"]`), run: $<SVGPathElement>(`[data-run="${id}"]`) }));
  const steps = [...root.querySelectorAll<HTMLButtonElement>("[data-step]")];
  const mb = $<HTMLElement>("[data-mb]"), bar = $<HTMLElement>("[data-bar]"), typed = $<HTMLElement>("[data-typed]"), cmd = $<HTMLElement>("[data-cmd]");
  const pointer = $<HTMLElement>("[data-pointer]"), screen = $<HTMLElement>("[data-screen]"), clock = $<HTMLElement>("[data-clock]");
  const hold = $<HTMLButtonElement>("[data-hold]");
  const total = Object.values(parts).reduce((n, p) => n + p.mb, 0);
  const text = (el: Element, s: string) => { if (el.textContent !== s) el.textContent = s; };

  // The lines follow the cards, which stand left to right on a wide page and top to bottom on a phone.
  function lay() {
    const g = graph.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${g.width} ${g.height}`);
    const narrow = matchMedia("(max-width: 860px)").matches;
    for (const l of lines) {
      const [a, b] = l.id.split("-").map((n) => cards[n].getBoundingClientRect());
      const across = !narrow || b.top < a.bottom;
      const [x1, y1, x2, y2] = across
        ? [a.right - g.left, a.top + a.height / 2 - g.top, b.left - g.left, b.top + b.height / 2 - g.top]
        : [a.left + a.width / 2 - g.left, a.bottom - g.top, b.left + b.width / 2 - g.left, b.top - g.top];
      const d = across
        ? `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`
        : `M${x1} ${y1}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`;
      l.still.setAttribute("d", d);
      l.run.setAttribute("d", d);
    }
  }

  function draw(t: number) {
    const at = chapters.findLastIndex((c) => t >= c);
    steps.forEach((s, i) => {
      s.setAttribute("aria-pressed", String(i === at));
      s.style.setProperty("--done", String(part(t, chapters[i], chapters[i + 1] ?? END)));
    });
    let held = 0;
    for (const [name, p] of Object.entries(parts)) {
      const state = t < p.knock || t >= p.rest ? "asleep" : t < p.up ? "waking" : t >= QUIET ? "dozing" : "awake";
      cards[name].dataset.state = state;
      text(says[name], state === "awake" || state === "dozing" ? `${p.mb} MB` : state === "waking" ? "waking" : "asleep");
      held += p.mb * (ease(part(t, p.knock, p.up)) - ease(part(t, p.rest, p.rest + 350)));
    }
    text(mb, String(Math.round(held)));
    bar.style.transform = `scaleX(${held / total})`;
    for (const l of lines) {
      const from = calls[l.id].find((c) => t >= c && t < c + TRIP);
      l.run.style.opacity = from === undefined ? "0" : "1";
      if (from !== undefined) l.run.style.strokeDashoffset = String(0.3 - 1.3 * part(t, from, from + TRIP));
      const [a, b] = l.id.split("-");
      l.still.dataset.on = String(cards[a].dataset.state !== "asleep" && cards[b].dataset.state !== "asleep");
    }
    screen.dataset.show = t < chapters[1] ? "up" : t < SHOP ? "opening" : t < CLOSED ? "shop" : "closed";
    text(cmd, "doze up".slice(0, Math.round(7 * part(t, 500, 1300))));
    screen.dataset.ready = String(t >= 1900);
    text(typed, "storefront.market.doze".slice(0, Math.round(22 * part(t, 4400, 5400))));
    screen.style.setProperty("--load", String(ease(part(t, 5500, SHOP))));
    const move = ease(part(t, chapters[2], PRESS - 200));
    pointer.style.opacity = t >= chapters[2] && t < PLACED + 1200 ? "1" : "0";
    pointer.style.transform = `translate(${(1 - move) * -90}px, ${(1 - move) * -110}px) scale(${t >= PRESS && t < PRESS + 200 ? 0.8 : 1})`;
    screen.dataset.order = t < PRESS ? "no" : t < PLACED ? "sending" : "placed";
    const left = Math.round(120 * (1 - part(t, QUIET, SLEEP)));
    text(clock, t >= SLEEP ? "All asleep" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`);
    screen.dataset.rest = String(t >= SLEEP);
  }

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // What a chapter looks like once it has happened, for people who ask for no motion.
  const after = [3000, 11000, 17500, 26500];
  let t = still ? after[1] : 0, last = 0, frame = 0, held = still, seen = false;
  const tick = (now: number) => {
    t = (t + Math.min(100, now - (last || now))) % END;
    last = now;
    draw(t);
    frame = requestAnimationFrame(tick);
  };
  const go = () => {
    cancelAnimationFrame(frame);
    last = 0;
    root.dataset.held = String(held);
    text(hold, held ? "Play" : "Pause");
    if (!held && seen) frame = requestAnimationFrame(tick);
  };
  steps.forEach((s, i) => s.addEventListener("click", () => { t = held ? after[i] : chapters[i]; draw(t); go(); }));
  hold.addEventListener("click", () => { held = !held; go(); });
  new ResizeObserver(lay).observe(graph);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }, { threshold: 0.2 }).observe(root);
  lay();
  draw(t);
  // For the pictures the checks take: hold the story at one moment.
  root.addEventListener("story:at", (e) => { held = true; t = (e as CustomEvent<number>).detail; draw(t); go(); });
}

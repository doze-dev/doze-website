// The scroll of /tuesday/. It only says which beat is on, and in the middle which hour the light has run back to, so
// any jump lands on a whole picture. Everything between two pictures is a CSS transition.

// The light of the turn, from night back to morning; each sky in the window lies over the one before it.
const hours = ["a1", "noon", "late", "dusk", "night"];

export function film(root: HTMLElement) {
  const html = document.documentElement;
  const beats = [...root.querySelectorAll<HTMLElement>(".beat")];
  const at = beats.map((b) => Number(b.dataset.at));
  const middle = beats.findIndex((b) => b.dataset.scene === "turn"), turn = beats[middle];
  const ground = root.querySelector<HTMLElement>(".ground")!;
  const skies = [...turn.querySelectorAll<SVGElement>(".hour")];
  const starts = at.map((a, i) => (i ? (at[i - 1] + a) / 2 : -Infinity));
  let now = -1, hour = -1, frame = 0, turned = 0;

  function draw() {
    frame = 0;
    if (!html.classList.contains("staged")) return;
    const u = -root.getBoundingClientRect().top / beats[0].offsetHeight;
    const on = starts.findLastIndex((s) => u >= s);
    if (on !== now) {
      // Scrolled past faster than a picture can slide, or jumped: cut from whole picture to whole picture.
      const t = performance.now();
      root.classList.toggle("quick", now < 0 || Math.abs(on - now) > 1 || t - turned < 450);
      turned = t;
      beats.forEach((b, i) => { b.classList.toggle("on", i === on); b.classList.toggle("past", i < on); });
      ground.dataset.scene = beats[on].dataset.scene ?? "";
    }
    now = on;
    // Four steps back, the last one just before the beat's own place on the scroll.
    const done = (u - starts[middle]) / (at[middle] - 0.08 - starts[middle]);
    const h = 4 - Math.max(0, Math.min(4, Math.floor(done * 5)));
    if (h !== hour) {
      hour = h;
      turn.dataset.light = hours[h];
      skies.forEach((s, i) => (s.style.opacity = i <= h ? "1" : "0"));
      turn.classList.toggle("late", h === 0);
    }
    ground.dataset.light = beats[on].dataset.light;
  }
  const ask = () => { frame ||= requestAnimationFrame(draw); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  // Asking for less motion half way through is allowed too.
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
    html.classList.toggle("staged", !e.matches);
    turn.dataset.light = hours[0]; skies.forEach((s) => s.removeAttribute("style")); hour = now = -1; draw();
  });

  const marks = [...root.querySelectorAll<HTMLElement>(".mark")], end = root.nextElementSibling!;
  // A link to one beat goes straight there.
  if (location.hash) marks.find((m) => `#${m.id}` === location.hash)?.scrollIntoView({ behavior: "instant" });

  // One press of Page Down or the space bar is one beat, however tall the window is. After the last one comes the end.
  let aim = -1, rest = 0;
  window.addEventListener("keydown", (e) => {
    const way = e.key === "PageDown" || (e.key === " " && !e.shiftKey) ? 1 : e.key === "PageUp" || e.key === " " ? -1 : 0;
    if (!way || !html.classList.contains("staged") || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || (e.target as Element).closest?.("button, input, select, textarea, summary, dialog, [contenteditable]")) return;
    const tops = [...marks, end].map((m) => Math.round(m.getBoundingClientRect().top + scrollY));
    const last = marks.length;
    const here = aim >= 0 ? aim : scrollY > (tops[last - 1] + tops[last]) / 2 ? last : now;
    const to = here + way;
    // Before the first and after the last, the page scrolls as any other.
    if (to < 0 || to > last || (way < 0 && scrollY > tops[last] + 2)) return;
    e.preventDefault();
    if (e.repeat && aim >= 0) return;
    aim = to; clearTimeout(rest); rest = window.setTimeout(() => { aim = -1; }, 900);
    scrollTo({ top: to ? tops[to] : 0 });
  });
  for (const other of ["wheel", "touchstart", "pointerdown"]) addEventListener(other, () => { aim = -1; }, { passive: true });
  draw();
}

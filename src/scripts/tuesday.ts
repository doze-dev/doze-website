// The scroll of /tuesday/. It only says which beat is on, and in the middle which hour the light has run back to, so
// any jump lands on a whole picture. Everything between two pictures is a CSS transition.
import { lights } from "../lib/tuesday/light";

// The light of the turn, from night back to morning; each sky in the window lies over the one before it.
const hours = ["a1", "noon", "late", "dusk", "night"];

export function film(root: HTMLElement) {
  const html = document.documentElement;
  const beats = [...root.querySelectorAll<HTMLElement>(".beat")];
  const at = beats.map((b) => Number(b.dataset.at));
  const middle = beats.findIndex((b) => b.dataset.scene === "turn"), turn = beats[middle];
  const skies = [...turn.querySelectorAll<SVGElement>(".hour")];
  const starts = at.map((a, i) => (i ? (at[i - 1] + a) / 2 : -Infinity));
  let now = -1, hour = -1, frame = 0;

  function draw() {
    frame = 0;
    if (!html.classList.contains("staged")) return;
    const u = -root.getBoundingClientRect().top / beats[0].offsetHeight;
    const on = starts.findLastIndex((s) => u >= s);
    if (on !== now) beats.forEach((b, i) => { b.classList.toggle("on", i === on); b.classList.toggle("past", i < on); });
    now = on;
    // Four steps back, the last one just before the beat's own place on the scroll.
    const done = (u - starts[middle]) / (at[middle] - 0.08 - starts[middle]);
    const h = 4 - Math.max(0, Math.min(4, Math.floor(done * 5)));
    if (h === hour) return;
    hour = h;
    for (const [k, v] of Object.entries(lights[hours[h]])) turn.style.setProperty(`--${k}`, v);
    skies.forEach((s, i) => (s.style.opacity = i <= h ? "1" : "0"));
    turn.style.color = h > 2 ? "#fff" : "var(--ink)";
    turn.classList.toggle("late", h === 0);
  }
  const ask = () => { frame ||= requestAnimationFrame(draw); };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  // Asking for less motion half way through is allowed too.
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
    html.classList.toggle("staged", !e.matches);
    turn.removeAttribute("style"); skies.forEach((s) => s.removeAttribute("style")); hour = now = -1; draw();
  });
  draw();
}

// Every beat of /tuesday/ as one complete picture, 1000 by 860. The middle 700 is what a phone shows.
import * as cat from "./cat";
import { ashaBack, ashaBody, ashaHead, at, cuff, type Face, fill, flip, hand, line, plait, sam, sleeve } from "./people";
import { desk, kitchen, patch, view, windowed } from "./room";
import { bold, dal, laptop, lidBack, lidShut, mono, mug, note, phone, plant, steam, words } from "./things";

const asha = (x: number, y: number, s: number, f: Face, front: string, behind = "") => at(x, y, `${ashaBody()}${behind}${ashaHead(f)}${at(58, 112, plait(5), 1, -4)}${front}`, s);

// Ways to hold her arms
const mugArms = (hot = true) => sleeve("M-116 196C-160 280 -140 336 -72 330") + sleeve("M116 196C160 280 140 336 72 330") + at(0, 366, mug(hot)) + at(-32, 322, hand.round()) + cuff(-74, 332, -8) + at(34, 326, flip(hand.round())) + cuff(74, 336, 8);
const cheekArms = sleeve("M116 200C160 300 130 360 60 366") + sleeve("M-116 200C-190 330 -170 374 -130 330S-90 200 -78 160") + at(-68, 98, hand.rest(), 1, 12) + cuff(-76, 152, -78) + at(22, 364, hand.rest(), 0.95, -88) + cuff(58, 366, -2);
const keyArms = sleeve("M-116 196C-164 280 -140 340 -76 356") + sleeve("M116 196C164 280 140 340 76 356");
const waveArm = sleeve("M116 196C190 270 206 220 192 120") + at(188, 46, hand.wave(), 1, 8) + cuff(191, 108, -95);
const foldArms = sleeve("M-116 200C-166 300 -140 366 -60 360") + sleeve("M116 200C176 290 190 352 96 362") + at(-34, 356, flip(hand.rest()), 0.9, 84) + cuff(-66, 360, 0) + at(66, 366, hand.rest(), 0.95, -88) + cuff(102, 364, -4);

// One hand scratching her head, from behind.
const puzzled = sleeve("M116 196C214 236 236 80 142 2") + at(104, -40, hand.rest(), 0.98, -52) + cuff(140, 0, 38);
const dark = "#141316", panel = "#1f1e22", soft = "#a7a1ab";
const bar = (w: number, h = 34) => fill(`M0 0H${w}V${h}H0Z`, "#2b292f") + `<circle cx="18" cy="${h / 2}" r="5" fill="#ff5f57"/><circle cx="35" cy="${h / 2}" r="5" fill="#febc2e"/><circle cx="52" cy="${h / 2}" r="5" fill="#28c840"/>`;
const lines = (x: number, y: number, ws: number[], c = "#57525c", gap = 22) => ws.map((w, i) => `<rect x="${x}" y="${y + i * gap}" width="${w}" height="8" rx="4" fill="${c}"/>`).join("");
/** A part of the shop, with the face the home page gives it. */
export const tile = (x: number, y: number, name: string, tone: string, w = 200, more = "", size = 25) => `<g class="tile" transform="translate(${x} ${y})" ${more}><rect class="off" width="${w}" height="104" rx="14" fill="#2c1f28"/><rect class="on" width="${w}" height="104" rx="14" fill="${tone}"/>`
  + `<g class="off">${line("M20 26q7 13 16 0M48 26q7 13 16 0", 5, "#dccfd6")}${words(16, 80, name, size, "#dccfd6", bold)}</g><g class="on"><circle cx="28" cy="30" r="7" fill="#1a1016"/><circle cx="56" cy="30" r="7" fill="#1a1016"/>${words(16, 80, name, size, "#1a1016", bold)}</g></g>`;

const wide = (hour: Parameters<typeof windowed>[0], her: string, table: string, wall = "", sill = "") => at(-50, -10, patch() + kitchen() + wall + windowed(hour) + sill + her + desk() + table, 1.1);
const asleepOnSill = at(790, 452, cat.curled(), 0.72);
const gift = (x: number, y: number, r = 5, done = false) => note(x, y, r, "#ffe37a", [["gift", -34, -28, 1.7], ["note", -36, 6, 1.7]]) + (done ? line(`M${x + 24} ${y + 28}l15 17l34 -46`, 10, "#1f6a45") : "");
/** The phone at seven: the same one in the same place, nearest to us, both times. */
const seven = (kind: "ringing" | "talking", id: string, f: Face) => at(500, 588, `<g${kind === "ringing" ? ` class="ring"` : ""}>${phone(kind, id, f)}</g>`, 1.3, 3);
const glow = (x: number, y: number, r: number, id: string, a = 0.55) => `<radialGradient id="${id}"><stop offset="0" stop-color="#cdb6ff" stop-opacity="${a}"/><stop offset="1" stop-color="#cdb6ff" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
const todo = dal(296, 104, 3) + gift(306, 222, 4);
const potted = at(236, 652, plant(), 1.05);
const morning = () => wide("early", asha(462, 268, 1, { mouth: "smile", turn: 0.25 }, ""), potted + at(742, 654, lidBack()) + at(462, 268, mugArms()), todo, asleepOnSill);

const pinned = (n: number) => [
  gift(306, 222, 4), note(408, 82, 5, "#ffe37a", [["3000 ?", -40, -24, 1.15], ["3001", -34, 6, 1.6]]), note(182, 90, -7, "#ffe37a", [["8080", -36, -28, 1.7], ["??", -14, 6, 1.8]]),
  note(74, 112, 4, "#cfeec0", [["web", -34, -26, 1.8], ["= 3002", -38, 10, 1.05]]), note(184, 216, -4, "#ffc3a8", [["who has", -40, -22, 0.95], ["6379 ?", -38, 6, 1.1]]), note(72, 226, -6, "#ffe37a", [["not", -28, -26, 1.8], ["that one", -40, 10, 0.88]]),
].slice(0, n).join("");

const over = (screen: string, id: string, her: string, table: string, y = 560) => patch("M120 560L330 60H560L420 560Z") + desk(y) + at(535, y + 44, laptop(screen, id), 1.02) + table + her;

export interface Scene { light: string; art: () => string; /** What a phone frames: the middle and the width that must be seen. */ cam: [number, number, number] }
export const scenes: Record<string, Scene> = {
  title: { light: "early", cam: [572, 385, 740], art: () => wide("early", "", potted + at(742, 654, lidShut()) + at(470, 656, mug()), todo, asleepOnSill) },
  "8-40": { light: "early", cam: [572, 385, 740], art: morning },
  "9-10": { light: "early", cam: [530, 420, 700], art: () => over(
    fill("M0 0H520V330H0Z", dark) + bar(520) + `<g ${mono}>` + words(26, 84, "$ start the shop", 25, "#fff") + words(26, 126, "starting…", 25, soft) + `<rect x="14" y="154" width="492" height="112" rx="8" fill="#5a1f28"/>` + words(30, 198, "Can’t start:", 27, "#ffb4a4", bold) + words(30, 240, "port 3000 is already in use", 27, "#fff") + `</g>`,
    "s2", at(255, 636, ashaBack() + puzzled, 1.04), at(800, 672, mug(), 1.15)) },
  "10-30": { light: "mid", cam: [330, 385, 720], art: () => wide("noon", asha(462, 280, 1, { eyes: "tired", brow: "worry", mouth: "side", look: [0.5, 0.5], stray: true, tilt: -7 }, ""), potted + at(742, 654, lidBack()) + at(462, 280, cheekArms) + at(585, 664, mug(false), 0.92), dal(296, 104, 3) + pinned(7), "") },
  "13-00": { light: "noon", cam: [492, 410, 825], art: () => {
    const w = (x: number, y: number, id: string, inside: string, r: number, k = 336, h = 232) => at(x, y, `<clipPath id="${id}"><rect width="${k}" height="${h}" rx="12"/></clipPath>` + fill(`M10 20H${k + 8}V${h + 14}H10Z`, "#1a101622") + `<g clip-path="url(#${id})">${fill(`M0 0H${k}V${h}H0Z`, dark)}${inside}${bar(k)}</g>`, 1, r);
    return asha(500, 356, 1.42, { eyes: "open", brow: "worry", mouth: "flat", look: [0.55, 0.75], turn: 0.35, stray: true, tilt: 3 }, "")
      + w(120, 60, "f1", lines(20, 56, [220, 180, 260, 150, 240, 200, 120, 230], "#4d6f8a"), -4, 250, 214) + w(640, 40, "f2", lines(20, 56, [180, 210, 130, 220, 160, 190, 90], "#5b7a5f"), 3, 240, 210)
      + w(98, 520, "f3", lines(20, 56, [260, 200, 280, 170, 240, 270, 210], "#57525c"), 3) + w(520, 508, "f4", lines(22, 58, [260, 210], "#57525c", 24) + fill("M0 104H366V190H0Z", "#5a1f28") + `<g ${mono}>` + words(20, 138, "orders", 25, "#ffb4a4", bold) + words(20, 172, "stopped at 12:14", 27, "#fff") + `</g>` + lines(22, 210, [240, 180], "#57525c", 24), -3, 366, 252);
  } },
  "15-30": { light: "late", cam: [502, 420, 740], art: () => {
    const steps = ["1. Install the database.", "2. Not the newest one.", "3. Copy my settings.", "4. Ask me for the keys.", "5. Port 3000. Or 3001.", "6. Start orders first.", "7. No, sorry: last.", "8. If it stops, start again.", "9. Wait a bit first.", "10. Or ask me. Sorry!"];
    return desk(730) + asha(270, 452, 0.98, { eyes: "down", brow: "worry", mouth: "side", turn: 0.5, tilt: 4, stray: true }, keyArms + at(-52, 372, hand.keys()) + at(52, 372, hand.keys()) + cuff(-70, 352, 20) + cuff(70, 352, -20)) + at(270, 846, `<rect x="-150" y="-26" width="300" height="400" rx="8" fill="var(--lap)"/>`)
      + `<clipPath id="sc"><circle cx="0" cy="0" r="58"/></clipPath>` + at(470, 112, `<circle r="64" fill="#fff"/><circle r="58" fill="#cfeec0"/><g clip-path="url(#sc)"><g class="samc">${at(0, 12, sam({ brow: "up", mouth: "smile" }), 0.44)}</g></g>`)
      + fill("M556 74q0 -18 18 -18h262q18 0 18 18v64q0 18 -18 18h-262q-18 0 -18 -18v-6l-22 -22l22 -8z", "#fff") + words(582, 118, "How do I run it?", 31, "#1a1016", bold)
      + fill("M424 214q0 -20 20 -20h394q20 0 20 20V1000H424Z", "#fff") + fill("M424 470l-30 14l30 18z", "#fff") + steps.map((t, i) => words(452, 252 + i * 58, t, 29, "#1a1016", `font-weight="500"`)).join("") + line("M452 535H752M452 593H738", 4, "#c0463c");
  } },
  "18-50": { light: "dusk", cam: [560, 385, 690], art: () => {
    const arm = (d: string) => line(d, 68, "var(--top-2)") + line(d, 61, "var(--top)");
    const shoulder = `<ellipse cx="262" cy="580" rx="40" ry="44" fill="var(--top)" transform="rotate(35 262 580)"/>`;
    const her = fill("M232 690C222 560 292 486 400 486S578 560 568 690Z", "var(--top)") + line("M300 560l5 7l5 -7M500 566l5 7l5 -7M268 610l5 7l5 -7M530 616l5 7l5 -7M286 640l5 7l5 -7", 3, "var(--top-2)") + line("M322 534Q400 590 478 534", 17, "var(--top-3)");
    const arms = arm("M546 588C612 640 606 690 520 684L330 680") + arm("M254 588C186 640 196 694 284 688L452 684") + at(498, 684, hand.rest(), 1.02, 90) + cuff(458, 684, 0, "var(--top-3)", 61) + shoulder + at(800, 0, flip(shoulder));
    return wide("dusk", "", at(770, 652, lidBack(), 0.9) + her + at(800, 0, flip(arms)) + at(462, 610, plait(4), 1, -38) + at(400, 536, ashaHead({ eyes: "tired", brow: "worry", mouth: "side", look: [0.95, -0.35], turn: 0.55, tilt: 7, stray: true }), 1.12)
      + at(802, 690, mug(false), 0.95) + at(626, 700, mug(false), 0.95) + at(712, 712, mug(false), 1) + at(772, 758, mug(false), 1.08) + at(132, 712, mug(false), 1.05), pinned(7) + gift(306, 222, 4, true) + dal(296, 104, 3));
  } },
  "19-00": { light: "night", cam: [505, 385, 740], art: () => wide("night", glow(500, 520, 380, "g1") + asha(270, 300, 1, { eyes: "down", brow: "worry", mouth: "sad", look: [0.9, 0], turn: 0.85, tilt: 10, stray: true }, ""),
    at(742, 668, laptop(fill("M0 0H520V330H0Z", "#3b3566") + at(24, 22, fill("M0 0H250V170H0Z", "#1a1730") + lines(18, 26, [180, 140, 200, 110, 160], "#5a5486")) + at(250, 40, fill("M0 0H248V200H0Z", "#241f42") + lines(18, 26, [170, 200, 120, 190, 150], "#6f689c")), "s7"), 0.6) + at(718, 672, cat.curled(), 0.86)
    + at(270, 300, foldArms) + glow(440, 550, 240, "g2", 0.32) + seven("ringing", "p7", { mouth: "smile" }), dal(296, 104, 3) + note(408, 82, 5, "#a68f5e", [["3000 ?", -40, -24, 1.15], ["3001", -34, 6, 1.6]])) },
  turn: { light: "a1", cam: [500, 385, 740], art: () => {
    const hours = ["early", "noon", "late", "dusk", "night"] as const;
    const inner = hours.map((h, i) => `<g class="hour h${i}">${view(h)}</g>`).join("");
    return at(-564, 0, windowed("early", "", inner) + at(840, 452, cat.curled(), 0.8) + at(604, 450, plant(), 0.62), 1.4);
  } },
  "a8-40": { light: "a1", cam: [572, 385, 740], art: morning },
  "a9-10": { light: "a1", cam: [530, 420, 700], art: () => over(
    fill("M0 0H520V330H0Z", dark) + bar(520) + `<g ${mono}>` + words(22, 74, `<tspan fill="#f0a24b">~/market</tspan> doze up`, 27, "#fff") + `</g>` + `<g class="opens"><g transform="translate(172 92)"><rect width="390" height="260" rx="10" fill="#ece7e3"/><rect x="14" y="9" width="356" height="32" rx="8" fill="#fff"/>${words(28, 32, "storefront.market.doze", 21, "#1a1016")}<image href="/media/tuesday-shop.webp" y="50" width="390" height="250" preserveAspectRatio="xMinYMin slice"/></g></g>` + tile(14, 96, "storefront", "#f0a24b", 142, 'style="--n:0"', 22) + tile(14, 208, "gateway", "#f0a24b", 142, 'style="--n:1"', 22),
    "t2", at(255, 636, ashaBack(), 1.04), at(800, 672, mug(), 1.15)) },
  "a9-15": { light: "a2", cam: [588, 420, 640], art: () => patch("M-40 860L330 60H640L300 860Z") + dal(690, 120, 5) + gift(806, 138, -4) + asha(470, 322, 1.32, { eyes: "down", brow: "calm", mouth: "smile", turn: 0.2, tilt: 3 }, keyArms) + desk(772) + at(470, 800, lidBack(), 1.5) + at(790, 806, mug(), 1.5) + at(130, 800, plant(), 1.15) },
  "a13-00": { light: "a3", cam: [500, 440, 690], art: () => {
    const page = fill("M0 0H520V330H0Z", dark) + bar(520, 30) + `<circle cx="30" cy="62" r="7" fill="#ff6b6b"/>` + words(46, 71, `orders<tspan dx="14" font-size="23" font-weight="400" fill="#ff8f8a">crashing</tspan>`, 28, "#fff", bold) + `<rect x="386" y="46" width="118" height="34" rx="17" fill="none" stroke="#ff6b6b" stroke-width="2"/>` + words(445, 70, "try 2 of 5", 21, "#ff8f8a", `text-anchor="middle"`)
      + `<rect x="16" y="94" width="488" height="76" rx="10" fill="#43212a"/>` + words(32, 125, "It exits soon after starting.", 24, "#fff", bold) + words(32, 155, "doze tries again in 4s…", 23, "#eac9cc")
      + `<rect x="16" y="182" width="488" height="136" rx="10" fill="${panel}"/>` + words(32, 214, "What it said", 24, "#fff", bold) + `<g ${mono}>` + words(32, 256, "CATALOG_ULR is not set", 30, "#ffb4a4", bold) + words(32, 292, "exited with status 2", 23, soft) + `</g>`;
    return patch("M120 560L330 60H560L420 560Z") + desk(560) + at(500, 604, laptop(page, "t4"), 1.2) + at(372, 800, bowl(), 1.2) + at(212, 712, mug(false), 1.05) + at(372, 800, sleeve("M640 150C480 170 380 70 236 -96") + at(152, -168, hand.grip(), 1.05, 24) + cuff(212, -122, 48), 1.1);
  } },
  "a15-30": { light: "a3", cam: [512, 430, 750], art: () => fill("M500 -900H2200V1800H500Z", "#8fc9ea") + fill("M640 120h230v190h-230z", "#fdf8f4") + fill("M654 134h202v162h-202z", "#cfe9f8") + fill("M654 250q60 -40 100 -8t102 -6v60h-202z", "#6fa58f") + dal(206, 130, -5) + gift(334, 120, 5, true)
    + asha(262, 372, 1, { eyes: "happy", brow: "up", mouth: "grin", turn: 0.35, tilt: 4 }, "") + at(760, 372, `<g class="samc">${sam({ eyes: "happy", brow: "up", mouth: "laugh", turn: -0.35, tilt: -4 })}</g>`)
    + desk(730) + at(262, 372, sleeve("M-116 200C-160 300 -130 360 -40 366") + at(-14, 364, flip(hand.rest()), 0.95, 88) + cuff(-44, 366, 0) + waveArm) + at(760, 372, `<g class="samc">${sleeve("M116 200C160 300 130 360 40 366", "--sam-1") + at(14, 364, hand.rest(), 0.95, -88)}${flip(sleeve("M116 196C190 270 206 220 192 120", "--sam-1") + at(188, 46, hand.wave(), 1, 8))}</g>`)
    + at(262, 850, lidBack(), 0.86) + at(760, 850, lidBack(), 0.86) },
  "a17-40": { light: "a4", cam: [485, 385, 780], art: () => {
    const walking = at(108, 346, line("M-8 -26L-14 0M4 -26L12 -2", 7, "#4b2b44") + fill("M-14 -58q12 -10 24 0l4 34h-32z", "#3f97c8") + `<circle cx="-2" cy="-70" r="11" fill="#28131d"/>` + line("M-6 -62q-6 14 -4 30", 6, "#28131d") + line("M10 -50q12 8 12 20", 6, "#3f97c8"), 1.55);
    const path = fill("M0 326C60 318 120 340 200 332S300 340 340 334V360H0Z", "#e9c987");
    const screen = fill("M0 0H520V330H0Z", "#1a1016") + words(26, 82, "market", 38, "#fff", bold) + `<g class="slept">${words(26, 284, "3 asleep", 28, "#dccfd6")}</g>` + ["storefront", "gateway", "identity"].map((t, i) => tile(18 + i * 164, 122, t, "#f0a24b", 156, `style="--n:${i}"`, 23)).join("");
    return patch("M-80 640L240 180H520L200 640Z") + kitchen() + dal(420, 74, -5) + windowed("late", path + walking) + at(800, 452, cat.sitting(), 0.72) + desk() + at(396, 700, laptop(screen, "t6"), 0.94) + at(742, 672, mug(false));
  } },
  "a19-00": { light: "a5", cam: [505, 385, 740], art: () => {
    const stove = fill("M-1600 690H1400V1400H-1600Z", "var(--desk-2)") + fill("M-1600 660H1400V694H-1600Z", "var(--desk)") + fill("M120 640h330v22h-330z", "#3a2b34");
    const pan = fill("M156 536h262v78q0 28 -28 28h-206q-28 0 -28 -28z", "#7a7380") + fill("M156 536h60v106h-32q-28 0 -28 -28z", "#6a6370") + `<ellipse cx="287" cy="536" rx="131" ry="24" fill="#8e8794"/><ellipse cx="287" cy="536" rx="116" ry="18" fill="#eba52c"/>` + line("M210 534q20 -8 40 0M300 542q22 -7 44 0", 4, "#ffd36b") + `<path d="M326 530q8 -10 16 0q-8 6 -16 0zM246 542q8 -10 16 0q-8 6 -16 0z" fill="#3f8f63"/>` + line("M150 562h-34M424 562h34", 15, "#5b5460");
    const stir = (d: string) => line(d, 65, "var(--top-2)") + line(d, 58, "var(--top)") + `<circle cx="-152" cy="224" r="16" fill="var(--top)"/>`;
    return wide("night", asha(270, 300, 1, { eyes: "happy", brow: "up", mouth: "laugh", turn: 0.7, tilt: 8 }, sleeve("M116 200C176 300 170 350 90 330")), stove + at(-28, 0, at(287, 526, steam(-40, -10, 1.3) + steam(60, 0, 1)) + pan)
      + line("M196 536L176 410", 14, "var(--wood)") + at(270, 300, stir("M-108 200C-160 330 -262 300 -146 166")) + at(178, 436, flip(hand.grip()), 1.1, -30) + cuff(142, 462, -48, "var(--top-3)", 60)
      + at(742, 668, lidShut(), 0.76) + seven("talking", "p14", { eyes: "happy", brow: "up", mouth: "laugh", tilt: -4 }), dal(296, 104, 3), at(724, 452, cat.curled(), 0.72));
  } },
};
/** Lunch: rice, dal's green cousin and a spoon in it. */
const bowl = () => line("M52 -72L118 -132", 11, "#8e8794") + `<ellipse cx="0" cy="-66" rx="104" ry="26" fill="#fff6e6"/><path d="M-84 -68C-70 -104 -20 -112 6 -92C30 -108 76 -98 86 -68C40 -52 -40 -52 -84 -68Z" fill="#fffdf6"/><path d="M4 -92C30 -108 76 -98 86 -68C60 -60 36 -57 14 -57C-4 -66 -6 -82 4 -92Z" fill="#6b8f3a"/><circle cx="40" cy="-84" r="9" fill="#e5484d"/><circle cx="62" cy="-74" r="8" fill="#e5484d"/><circle cx="22" cy="-72" r="7" fill="#f6c945"/>` + fill("M-104 -66C-100 -6 -60 0 0 0S100 -6 104 -66C70 -44 -70 -44 -104 -66Z", "#3f97c8") + fill("M-104 -66C-100 -6 -60 0 -20 0C-60 -14 -74 -34 -76 -54Z", "#2f7fae") + line("M-60 -24q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0", 4, "#cfe9f8");

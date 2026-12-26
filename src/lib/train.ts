// The home page's night train: what passes outside the window, and Asha at her table in front of it. She, her laptop and
// her mug are the ones of /tuesday/ (src/lib/tuesday).
import { ashaBack, at, fill, line } from "./tuesday/people";
import { bold, laptop, mono, mug, words } from "./tuesday/things";

/** One stretch of land, 1600 wide, that joins itself at both ends: a CSS background. */
const land = (h: number, inside: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="${h}" viewBox="0 0 1600 ${h}">${inside}</svg>`)}")`;
const lit = (spots: [number, number][], r = 3) => spots.map(([x, y]) => `<rect x="${x}" y="${y}" width="${r * 2}" height="${r * 2.6}" fill="#ffcf6b"/>`).join("");
const pine = (x: number, y: number, s: number) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -90L22 -44H12L30 -8H-30L-12 -44H-22Z" fill="#150d20"/>`;
const house = (x: number, y: number, w: number) => `<path d="M${x} ${y}v-${w * .5}l${w / 2} -${w * .36}l${w / 2} ${w * .36}v${w * .5}z" fill="#1f1330"/>` + lit([[x + w * .22, y - w * .36], [x + w * .6, y - w * .36]], w * .075);
const wire = (y: number) => `<path d="M0 ${y}Q400 ${y + 44} 800 ${y}T1600 ${y}" fill="none" stroke="#0f0917" stroke-width="2.500"/><path d="M800 ${y}Q1200 ${y + 44} 1600 ${y}" fill="none" stroke="#0f0917" stroke-width="2.500"/>`;
const pole = (x: number) => `<path d="M${x - 5} 0h10v330h-10zM${x - 38} 22h76v8h-76zM${x - 28} 54h56v7h-56z" fill="#0f0917"/>`;
/** From far to near: what is drawn, how high it is, and how many seconds 1600 pixels of it take. */
export const outside = [
  { h: 300, s: 190, art: land(300, `<path d="M0 170C120 90 220 60 340 120S560 210 700 130S960 20 1120 90S1420 230 1600 170V300H0Z" fill="#5a2f5c"/>`) },
  { h: 230, s: 95, art: land(230, `<path d="M0 120C160 60 300 70 440 120S760 170 900 100S1240 50 1380 100S1540 140 1600 120V230H0Z" fill="#38204a"/>` + lit([[330, 118], [346, 124], [372, 116], [398, 128], [1010, 108], [1034, 100], [1050, 112], [1300, 104]], 2)) },
  { h: 200, s: 40, art: land(200, house(180, 118, 62) + house(262, 122, 46) + house(1090, 104, 58) + pine(420, 128, .8) + pine(462, 132, 1) + pine(520, 130, .7) + pine(890, 122, 1) + pine(935, 122, .75) + pine(1290, 116, .9) + pine(1330, 120, 1.150) + `<path d="M0 118C200 104 420 134 640 122S1000 96 1200 108S1480 128 1600 118V200H0Z" fill="#1f1330"/>`) },
  { h: 165, s: 11, art: land(165, wire(26) + wire(57) + pole(800) + pole(0) + pole(1600)) },
];

const tile = (x: number, y: number, name: string, tone: string) => at(x, y, `<rect width="152" height="88" rx="13" fill="${tone}"/><circle cx="26" cy="27" r="6.500" fill="#1a1016"/><circle cx="50" cy="27" r="6.500" fill="#1a1016"/>` + words(15, 70, name, 23, "#1a1016", bold));
const screen = fill("M0 0H520V330H0Z", "#1a1016") + words(22, 50, "market", 32, "#fff", bold) + `<circle cx="352" cy="40" r="7" fill="#9be3a8"/>` + words(368, 48, "14 running", 24, "#cfeec0", `font-weight="600"`)
  + tile(18, 78, "storefront", "#f0a24b") + tile(184, 78, "orders", "#f0a24b") + tile(350, 78, "payments", "#f0a24b") + tile(18, 180, "Postgres", "#b28bf7") + tile(184, 180, "Kafka", "#ffd60a") + tile(350, 180, "S3", "#5bb8e8")
  + `<g ${mono}>` + words(22, 306, `<tspan fill="#f0a24b">~/market</tspan> doze up`, 21, "#fff") + `</g>`;
/** Her phone, against the mug: the time, and nobody to talk to. */
const phone = `<rect x="-80" y="-146" width="160" height="292" rx="26" fill="#0f0a14"/><rect x="-71" y="-137" width="142" height="274" rx="18" fill="#3b2a55"/>` + words(0, -66, "21:40", 46, "#fff", `font-weight="800" text-anchor="middle"`)
  + at(0, 24, `<path d="M-34 22v-12h12v12zM-15 22v-24h12v24zM4 22v-38h12v38zM23 22v-52h12v52z" fill="#8d7aa8"/>` + line("M-40 -36L42 32", 7, "#ffb4a4")) + words(0, 94, "No signal", 25, "#ffd9d0", `font-weight="700" text-anchor="middle"`);

const table = fill("M-4000 560H5000V584H-4000Z", "#7a4636") + fill("M-4000 584H5000V1400H-4000Z", "#4d2b2f") + line("M-300 572H120M210 574H700M790 571H1300", 2.5, "#5f352f");
const glow = `<radialGradient id="lap"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".34"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient><ellipse cx="480" cy="440" rx="440" ry="250" fill="url(#lap)"/>`;
/** 1000 wide. The table's edge is at 560, and it goes on past both sides. */
export const seat = () => glow + table + `<ellipse cx="480" cy="602" rx="430" ry="20" fill="#ffcf8a22"/>` + at(480, 604, laptop(screen, "seat"), 1.02) + at(868, 500, phone, .8, 5) + at(982, 668, mug(), 1.05)
  + at(150, 616, ashaBack(), 1.02);

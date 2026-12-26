// What stands about in the room, each on (0, 0) at the middle of its foot unless it says otherwise.
import { ashaHead, at, fill, line, ma, type Face } from "./people";

/** Asha's handwriting: each letter in one or two strokes, in a box 10 wide and 14 high (tails go below). */
const pen: Record<string, string> = {
  a: "M8 6C4 4 1 7 1 10S6 15 8 11M8 5V12Q8 14 10 14", b: "M1 0V13C6 16 9 12 8 9S3 6 1 9", c: "M8 6C3 4 1 8 1 10S4 15 8 13", d: "M8 7C4 4 1 7 1 10S6 15 8 11M9 0L8 12Q8 14 10 14", e: "M1 10H8C8 5 2 4 1 9S5 15 8 12",
  f: "M8 1C4 -1 4 3 4 6V14M1 6H7", g: "M8 6C4 4 1 7 1 10S6 14 8 10M8 5V15C8 19 3 19 1 17", h: "M1 0V14M1 9C3 5 8 5 8 9V14", i: "M4 6V13M4 1V2", k: "M1 0V14M8 6L1 10L8 14", l: "M3 0V12Q3 14 6 13", m: "M0 14V6M0 8C2 5 5 5 5 8V14M5 8C7 5 10 5 10 8V14", n: "M1 14V6M1 8C3 5 8 5 8 9V14",
  o: "M5 5C0 5 0 14 5 14S10 5 5 5", p: "M1 6V19M1 8C4 4 9 6 8 10S4 15 1 12", r: "M2 14V6M2 9C3 6 6 5 8 6", s: "M8 6C5 4 1 5 2 8S9 10 8 12S3 15 1 13", t: "M4 1V12Q5 15 8 13M1 5H8", u: "M1 6V11C1 15 7 14 8 11M8 6V14", v: "M1 6L5 14L8 6", w: "M0 6L3 14L5 8L7 14L10 6", y: "M1 6L5 13M9 6L3 19", x: "M1 6L8 14M8 6L1 14",
  0: "M5 1C0 1 0 14 5 14S10 1 5 1", 1: "M2 3L5 1V14", 2: "M1 4C2 -1 9 1 8 5C7 8 3 11 1 14H9", 3: "M1 2C5 -1 9 2 7 5C6 7 4 7 4 7C9 7 10 12 6 14S1 13 1 12", 4: "M6 1L1 9H9M7 5V14", 5: "M8 1H2L1 7C5 4 9 7 8 10S3 16 1 13", 6: "M8 1C3 1 1 6 1 10S8 15 8 10S2 7 1 10", 7: "M1 1H9L4 14", 8: "M5 7C0 5 2 0 5 1S9 5 5 7S-1 13 5 14S11 9 5 7", 9: "M8 5C6 9 1 7 1 4S8 -1 8 5L7 14",
  "=": "M1 7H9M1 11H9", "?": "M1 3C2 -1 9 0 8 4C7 7 4 7 4 10M4 14V13.900", ",": "M4 13L2 17", ":": "M4 6V6.200M4 13V13.200", "!": "M4 0V9M4 13.900V14",
};
export function written(text: string, x: number, y: number, s = 2, c = "#1a1016", w = 1.5) {
  let out = "", at = 0;
  for (const ch of text) { if (pen[ch]) out += `<path d="${pen[ch]}" transform="translate(${at})"/>`; at += ch === " " ? 7 : ch === "i" || ch === "l" ? 9 : 12.5; }
  return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${out}</g>`;
}
/** A paper note with writing on it, its middle at (x, y). */
export const note = (x: number, y: number, r: number, c: string, lines: [string, number, number, number?][], w = 96, h = 84) =>
  at(x, y, fill(`M${-w / 2 + 3} ${-h / 2 + 5}h${w}v${h - 14}q-4 8 -14 10h${-w + 14}z`, "#1a101626") + fill(`M${-w / 2} ${-h / 2}h${w}v${h - 14}l-14 14h${-w + 14}z`, c) + fill(`M${w / 2} ${h / 2 - 14}l-14 14v-10q0 -4 4 -4z`, "#1a101633") + lines.map(([t, dx, dy, s]) => written(t, dx, dy, s)).join(""), 1, r);
/** The one note that is there both times. */
export const dal = (x: number, y: number, r = -4) => note(x, y, r, "#fff", [["dal", -36, -30, 2.2], ["7 pm!", -37, 9, 1.5]]) + at(x, y - 40, fill("M-20 -8h40v16h-40z", "#f0a24bcc"), 1, r - 3);

export const steam = (x: number, y: number, s = 1) => at(x, y, `<g class="steam">${line("M-16 0C-28 -20 -4 -34 -16 -58", 7, "var(--steam)")}${line("M4 -6C-8 -30 18 -44 4 -76", 7, "var(--steam)")}${line("M22 0C12 -18 32 -30 22 -50", 7, "var(--steam)")}</g>`, s);
export const mug = (hot = true, coffee = true) => fill("M-36 -84h72v64q0 20 -20 20h-32q-20 0 -20 -20z", "var(--mug)") + fill("M-36 -84h20v84q-20 0 -20 -20z", "var(--mug-2)") + line("M36 -64q28 -2 26 22t-28 22", 10, "var(--mug)") + `<ellipse cx="0" cy="-84" rx="36" ry="9" fill="var(--mug-2)"/><ellipse cx="0" cy="-83" rx="29" ry="6" fill="${coffee ? "#5a2f22" : "#cdbdb6"}"/>` + (hot ? steam(0, -102) : "");
export const plant = () => line("M0 -58C-4 -100 -2 -130 4 -160M0 -60C-20 -90 -40 -100 -58 -104M0 -60C20 -84 40 -92 60 -92", 6, "var(--leaf-2)")
  + fill("M4 -150C-22 -176 -20 -206 6 -226C30 -204 30 -174 4 -150Z", "var(--leaf)") + fill("M-50 -98C-88 -88 -106 -104 -112 -130C-80 -136 -56 -126 -50 -98Z", "var(--leaf)") + fill("M52 -88C62 -122 84 -132 112 -128C108 -98 86 -80 52 -88Z", "var(--leaf)") + fill("M-4 -112C-36 -118 -52 -138 -50 -164C-20 -160 -4 -142 -4 -112Z", "var(--leaf-2)") + fill("M2 -108C10 -138 30 -152 56 -150C54 -122 34 -106 2 -108Z", "var(--leaf-2)")
  + line("M4 -156V-210M-56 -102L-98 -124M58 -92L100 -120", 2.5, "var(--leaf-3)")
  + fill("M-40 -64h80l-9 58q-1 6 -8 6h-46q-7 0 -8 -6z", "var(--pot)") + fill("M-46 -70h92v18h-92z", "var(--pot-2)");
/** A laptop's back, 270 wide. */
export const lidBack = () => fill("M-126 -168q0 -14 14 -14h224q14 0 14 14v162h-252z", "var(--lap)") + fill("M-126 -168q0 -14 14 -14h30l-40 176h-4z", "var(--lap-2)") + `<circle cx="0" cy="-94" r="22" fill="var(--lap-2)"/>` + line("M-13 -96q5 7 10 0M3 -96q5 7 10 0", 4, "var(--lap)") + fill("M-140 -8h280q0 8 -10 8h-260q-10 0 -10 -8z", "var(--lap-3)");
export const lidShut = () => fill("M-136 -18q0 -5 8 -5h256q8 0 8 5v5h-272z", "var(--lap)") + fill("M-140 -13h280q0 13 -14 13h-252q-14 0 -14 -13z", "var(--lap-3)");
/** A laptop from the front, screen area 520 by 330 from (-260, -376); `screen` is drawn from its top left. */
export function laptop(screen: string, id: string) {
  return fill("M-276 -378q0 -16 16 -16h520q16 0 16 16v352h-552z", "#1a1016") + `<clipPath id="${id}"><rect width="520" height="330" rx="5"/></clipPath><g transform="translate(-260 -378)" clip-path="url(#${id})">${screen}</g>`
    + fill("M-318 -30h636l16 22q4 8 -10 8h-648q-14 0 -10 -8z", "var(--lap-3)") + fill("M-54 -30h108l-5 9h-98z", "var(--lap-2)");
}
export const words = (x: number, y: number, t: string, size = 24, c = "#fff", more = "") => `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" ${more}>${t}</text>`;
export const mono = `class="m"`;
export const bold = `font-weight="800"`;

/** A phone, 150 by 280, its middle at (0, 0). Ma is on it, ringing or talking. */
export function phone(kind: "ringing" | "talking" | "off", id: string, f: Face = {}) {
  const lit = kind !== "off";
  return `<rect x="-80" y="-146" width="160" height="292" rx="26" fill="#1a1016"/><clipPath id="${id}">${kind === "ringing" ? `<path d="M-71 52V-119q0 -18 18 -18h106q18 0 18 18V52z"/>` : `<rect x="-71" y="-137" width="142" height="274" rx="18"/>`}</clipPath><g clip-path="url(#${id})"><rect x="-71" y="-137" width="142" height="274" fill="${lit ? "#cdb6ff" : "#2c1f28"}"/>`
    + (kind === "ringing" ? at(0, -22, ma(f), .46) + words(0, -98, "Ma", 34, "#1a1016", `font-weight="800" text-anchor="middle"`) + `</g><g><circle cx="-32" cy="94" r="22" fill="#e5484d"/><circle cx="32" cy="94" r="22" fill="#3fb96c"/>` + line("M-42 98q10 -10 20 0", 6, "#fff") + at(32, 94, line("M-10 4q10 -10 20 0", 6, "#fff"), 1, -90)
      : kind === "talking" ? at(0, -4, ma(f), .62) + `<rect x="24" y="-126" width="38" height="52" rx="7" fill="#f7b85f"/>` + at(43, -98, ashaHead({ eyes: "happy", mouth: "laugh" }), 0.13) : "") + `</g>`;
}
export const jar = (x: number, y: number, c: string, h = 66) => at(x, y, fill(`M-24 ${-h}h48v${h - 8}q0 8 -8 8h-32q-8 0 -8 -8z`, "var(--glass)") + fill(`M-20 ${-h * .62}h40v${h * .62 - 9}q0 5 -5 5h-30q-5 0 -5 -5z`, c) + fill(`M-26 ${-h - 12}h52v15h-52z`, "var(--wood)"));

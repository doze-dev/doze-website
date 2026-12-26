// The people of /tuesday/, from shared parts, so Asha is the same Asha in every picture. A head stands on (0, 0), the
// middle of the face; shoulders are 200 below it. Colours are CSS variables that a scene's light sets.
type Eyes = "open" | "down" | "closed" | "happy" | "wide" | "tired";
type Brow = "calm" | "worry" | "frown" | "up";
type Mouth = "smile" | "grin" | "flat" | "side" | "sad" | "small" | "laugh";
export interface Face { eyes?: Eyes; brow?: Brow; mouth?: Mouth; turn?: number; look?: [number, number]; tilt?: number; stray?: boolean }

export const line = (d: string, w = 4, c = "var(--line)", more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const fill = (d: string, c: string, more = "") => `<path d="${d}" fill="${c}" ${more}/>`;
export const at = (x: number, y: number, inside: string, s = 1, r = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ""}${s === 1 ? "" : ` scale(${s})`}">${inside}</g>`;
export const flip = (inside: string) => `<g transform="scale(-1 1)">${inside}</g>`;

let ids = 0;
function eye(x: number, kind: Eyes, [lx, ly]: [number, number], side: number) {
  const lash = (d: string, w = 5) => line(d, w, "var(--hair)");
  if (kind === "closed") return lash(`M${x - 14} 9Q${x} 18 ${x + 14} 9`) + lash(`M${x + side * 14} 9l${side * 5} 2`, 3.5);
  if (kind === "happy") return lash(`M${x - 14} 13Q${x} -3 ${x + 14} 13`, 5.5);
  if (kind === "down") {
    // Looking at something low: the lid comes half way, and the iris rests on the lower one.
    const id = `eye${ids++}`, i = x + lx * 6, lid = `M${x - 16} 7Q${x} 4 ${x + 16} 6`;
    return `<g class="blink"><clipPath id="${id}"><path d="${lid}Q${x + 9} 24 ${x} 24T${x - 16} 7Z"/></clipPath>` + fill(`M${x - 16} 7Q${x} -15 ${x + 16} 6Q${x} 4 ${x - 16} 7Z`, "var(--skin-1)") + line(`M${x - 14} -1Q${x} -14 ${x + 14} -2`, 2.5, "var(--skin-2)")
      + `<g clip-path="url(#${id})"><rect x="${x - 20}" y="0" width="40" height="30" fill="var(--eye)"/><circle cx="${i}" cy="13" r="10" fill="var(--iris)"/><circle cx="${i}" cy="14" r="5" fill="var(--hair)"/><circle cx="${i + 4}" cy="10" r="2.4" fill="#fff"/></g>`
      + lash(lid, 5.5) + lash(`M${x + side * 16} 6.500l${side * 6} 2`, 3.5) + line(`M${x - 9} 25Q${x} 28 ${x + 9} 25`, 2, "var(--skin-2)") + "</g>";
  }
  const h = kind === "wide" ? 15 : kind === "tired" ? 9 : 13;
  const top = kind === "tired" ? 3 : 0;
  const id = `eye${ids++}`;
  return `<g class="${kind === "tired" ? "" : "blink"}"><clipPath id="${id}"><path d="M${x - 16} 8Q${x} ${8 - h * 1.75 + top} ${x + 16} 7Q${x} ${8 + h * 1.1} ${x - 16} 8Z"/></clipPath>`
    + `<g clip-path="url(#${id})"><rect x="${x - 20}" y="-20" width="40" height="50" fill="var(--eye)"/><circle cx="${x + lx * 6}" cy="${6 + ly * 5}" r="10.5" fill="var(--iris)"/><circle cx="${x + lx * 6}" cy="${6 + ly * 5}" r="5.5" fill="var(--hair)"/><circle cx="${x + lx * 6 + 4}" cy="${1.5 + ly * 5}" r="3.2" fill="#fff"/></g>`
    + lash(`M${x - 16} 8Q${x} ${8 - h * 1.75 + top} ${x + 16} 7`, 5) + lash(`M${x + side * 16} 7l${side * 6} -4`, 3.5)
    + (kind === "tired" ? line(`M${x - 11} 21Q${x} 25 ${x + 10} 21`, 2.5, "var(--skin-2)") : "") + "</g>";
}
const brows: Record<Brow, [number, number, number]> = { calm: [-19, -26, -20], up: [-27, -34, -27], worry: [-28, -27, -17], frown: [-14, -22, -24] };
function brow(x: number, kind: Brow, side: number) {
  const [inn, mid, out] = brows[kind];
  return line(`M${x - side * 15} ${inn}Q${x} ${mid} ${x + side * 18} ${out}`, 6.5, "var(--hair)");
}
const mouths: Record<Mouth, string> = {
  smile: line("M-21 57Q0 77 21 57", 4.5, "var(--lip)") + line("M-25 55q3 0 5 3M25 55q-3 0 -5 3", 3, "var(--skin-2)") + line("M-7 80q7 3 14 0", 2.5, "var(--skin-2)"),
  grin: fill("M-24 56Q0 63 25 55Q20 80 0 80T-24 56Z", "var(--mouth)") + fill("M-20 58.500Q0 64 21 57.500Q19 66 0 67T-20 58.500Z", "#fff"),
  laugh: fill("M-26 53Q0 60 27 52Q25 88 0 88T-26 53Z", "var(--mouth)") + fill("M-22 55.500Q0 61 23 54.500Q21 64 0 65T-22 55.500Z", "#fff") + fill("M-12 82Q0 72 13 81Q8 88 0 88T-12 82Z", "var(--lip)"),
  flat: line("M-15 64Q0 62 15 65", 4.5, "var(--lip)"),
  side: line("M-14 66Q4 66 17 59", 4.5, "var(--lip)"),
  sad: line("M-17 68Q0 57 17 67", 4.5, "var(--lip)"),
  small: line("M-10 63Q0 69 11 62", 4.5, "var(--lip)"),
};
export function features(f: Face) {
  const { eyes = "open", brow: b = "calm", mouth = "smile", turn = 0, look = [0, 0] } = f;
  const t = turn * 9;
  const near = 32 - Math.abs(turn) * 2;
  return `<ellipse cx="${-45 + t}" cy="42" rx="17" ry="10" fill="var(--blush)"/><ellipse cx="${45 + t}" cy="42" rx="17" ry="10" fill="var(--blush)"/>`
    + eye(-near + t, eyes, look, -1) + eye(near + t, eyes, look, 1) + brow(-near + t, b, -1) + brow(near + t, b, 1)
    + line(`M${3 + t * 1.6} 12Q${10 + t * 1.8} 34 ${8 + t * 1.8} 38Q${2 + t * 1.6} 44 ${-6 + t * 1.5} 40`, 3.6, "var(--skin-2)")
    + at(t * 1.2, 0, mouths[mouth]);
}

/** Asha's head. Hair parted at the side, a gold hoop, the plait begins behind it. */
export function ashaHead(f: Face = {}) {
  const t = (f.turn ?? 0) * 5;
  return `<g transform="rotate(${f.tilt ?? 0} 0 90)">`
    + fill("M-82 10C-104 -72 -58 -134 4 -134C74 -134 106 -68 90 16C90 60 92 96 74 126C58 134 40 124 30 104L-10 70C-50 70 -78 50 -82 10Z", "var(--hair)")
    + `<ellipse cx="${-75 + t * .4}" cy="16" rx="12" ry="18" fill="var(--skin-2)"/><ellipse cx="${75 + t * .4}" cy="16" rx="12" ry="18" fill="var(--skin)"/>`
    + fill("M-74 -30C-78 24 -66 62 -36 88C-16 105 14 105 34 88C63 64 78 26 74 -30C70 -100 -70 -100 -74 -30Z", "var(--skin)")
    + fill("M-74 -30C-78 24 -66 62 -36 88C-25 97 -12 101 0 101C-34 90 -55 60 -60 10C-62 -20 -60 -40 -52 -60C-66 -52 -73 -44 -74 -30Z", "var(--skin-1)")
    + features(f)
    // the hair in front: two sweeps from the parting, tucked behind the ears
    + fill("M26 -88C6 -56 -40 -46 -64 -14C-72 -2 -74 14 -76 32C-84 26 -88 20 -88 8C-104 -74 -56 -134 6 -134C74 -134 106 -70 88 14C87 22 84 28 77 32C76 10 74 -12 66 -30C56 -54 38 -66 26 -88Z", "var(--hair)")
    + line("M22 -102C-4 -74 -48 -64 -72 -28", 4, "var(--hair-2)") + line("M10 -116C-24 -104 -62 -82 -78 -40", 3.5, "var(--hair-2)") + line("M38 -98C48 -80 68 -62 76 -26", 4, "var(--hair-2)")
    + `<circle cx="-79" cy="42" r="9" fill="none" stroke="var(--gold)" stroke-width="4"/><circle cx="79" cy="42" r="9" fill="none" stroke="var(--gold)" stroke-width="4"/>`
    + (f.stray ? line("M-62 -20C-74 6 -66 34 -74 58", 4, "var(--hair)") + line("M30 -86C22 -70 36 -52 30 -36", 4, "var(--hair)") + line("M-20 -130C-26 -146 -40 -148 -48 -142", 4, "var(--hair)") + line("M40 -126C52 -142 62 -138 68 -130", 4, "var(--hair)") : "")
    + `</g>`;
}
/** The plait, falling from (0, 0): over a shoulder, or down her back. */
export function plait(n = 6, s = 1) {
  let out = "", y = 0;
  for (let i = 0; i < n; i++) {
    const w = 25 - i * 1.7, h = 34 - i;
    out += fill(`M0 ${y - 6}C${w * 1.2} ${y - 6} ${w * 1.4} ${y + h * .7} ${-2} ${y + h}C${-w * .3} ${y + h * .6} ${-w * .5} ${y + h * .2} 0 ${y - 6}Z`, "var(--hair)")
      + fill(`M0 ${y + 10}C${-w * 1.25} ${y + 4} ${-w * 1.4} ${y + h * .9} ${2} ${y + h + 14}C${w * .3} ${y + h * .8} ${w * .5} ${y + h * .4} 0 ${y + 10}Z`, "var(--hair)")
      + line(`M${w * .75} ${y + 4}C${w * .8} ${y + h * .5} ${w * .3} ${y + h * .8} -2 ${y + h}`, 3, "var(--hair-2)")
      + line(`M${-w * .8} ${y + 18}C${-w * .8} ${y + h * .8} ${-w * .3} ${y + h} 2 ${y + h + 12}`, 3, "var(--hair-2)");
    y += h - 5;
  }
  return `<g${s === 1 ? "" : ` transform="scale(${s})"`}>${out}${fill(`M-9 ${y + 4}h18v13h-18z`, "var(--gold)")}${fill(`M-9 ${y + 16}C-20 ${y + 40} -12 ${y + 58} 2 ${y + 66}C14 ${y + 52} 18 ${y + 36} 9 ${y + 16}Z`, "var(--hair)")}</g>`;
}
const torso = "M-46 114C-78 134 -116 140 -138 168C-152 200 -140 330 -136 460L136 460C140 330 152 200 138 168C116 140 78 134 46 114Z";
const knit = [[-78, 196], [-40, 206], [2, 190], [28, 222], [-60, 226], [-18, 236], [-84, 262], [96, 214], [-34, 296], [6, 300], [-90, 312], [48, 250], [92, 330], [-8, 340], [40, 350]].map(([x, y]) => `M${x} ${y}l5 7l5 -7`).join("");
/** Neck, jumper and collar. Head on (0, 0); the arms go over it. */
export function ashaBody() {
  return fill(torso, "var(--top)") + line("M-46 250C-30 262 -16 266 0 266M70 300C56 312 40 318 24 318M-70 356C-50 366 -30 368 -14 364", 3.5, "var(--top-2)") + line(knit, 3, "var(--top-2)")
    + fill("M-30 60L-32 122Q0 152 32 122L30 60Z", "var(--skin)") + fill("M-31 84C-10 112 14 108 31 90L32 100C14 124 -12 124 -31.500 108Z", "var(--skin-2)") + fill("M-30 60L-32 122Q-24 130 -14 134L-16 90Z", "var(--skin-2)")
    + line("M-45 114Q0 164 45 114", 17, "var(--top-3)") + line("M-40 122l-5 9M-22 136l-3 10M0 141v10M22 136l3 10M40 122l5 9", 2.5, "var(--top-2)");
}
/** A sleeve through its points, then the cuff at its end. */
export const sleeve = (d: string, c = "--top", w = 58) => line(d, w + 7, `var(${c}-2)`) + line(d, w, `var(${c})`) + cap(d, c, w);
const cap = (d: string, c: string, w: number) => { const [x, y] = d.slice(1).split(/[CLQS]/)[0].trim().split(/[ ,]/).map(Number); return `<circle cx="${x - Math.sign(x) * 9}" cy="${y - 1}" r="${w / 2 + 3}" fill="var(${c})"/>`; };
export const cuff = (x: number, y: number, r: number, c = "var(--top-3)", w = 58) => at(x, y, `<rect x="-12" y="${-w / 2}" width="24" height="${w}" rx="10" fill="${c}"/><path d="M-4 ${-w / 2 + 9}v${w - 18}M4 ${-w / 2 + 9}v${w - 18}" stroke="var(--top-2)" stroke-width="2.5" stroke-linecap="round"/>`, 1, r);

const finger = (d: string, w = 17) => line(d, w, "var(--skin)");
const crease = (d: string) => line(d, 3, "var(--skin-2)");
export const hand = {
  /** Four fingers round a mug from the left; the wrist is at (-34, 14). */
  round: () => finger("M-34 16L-10 12", 42) + finger("M-14 -14C2 -20 22 -20 36 -17") + finger("M-12 1C6 -3 26 -3 41 0") + finger("M-12 16C6 14 24 14 38 17") + finger("M-14 30C2 30 18 30 30 32", 15)
    + crease("M-4 -8C10 -12 24 -12 34 -9") + crease("M-2 8C12 5 26 6 38 8.500") + crease("M-4 23C10 22 22 23 32 25"),
  /** A loose fist, knuckles up, for a cheek to rest on. Wrist at (0, 40). */
  rest: () => finger("M0 26L0 14", 38) + fill("M-28 -2C-30 -24 -14 -32 4 -30C24 -28 30 -14 28 6C26 24 14 30 -2 28C-18 27 -27 16 -28 -2Z", "var(--skin)") + crease("M-14 -22C-17 -12 -16 -4 -12 4") + crease("M0 -25C-3 -14 -2 -4 1 4") + crease("M14 -22C12 -12 12 -4 14 2"),
  /** Palm out, fingers open. Wrist at (0, 46). */
  wave: () => finger("M0 46L0 20", 38) + fill("M-25 -4C-26 18 -18 32 0 32S26 18 25 -4C14 -14 -14 -14 -25 -4Z", "var(--skin)") + finger("M-17 0L-25 -38", 15) + finger("M-5 -4L-8 -50", 16) + finger("M8 -4L10 -48", 16) + finger("M19 2L27 -34", 15) + finger("M18 16C32 10 40 2 46 -10", 16) + crease("M-14 10Q2 20 14 6") + crease("M20 8Q12 14 10 24"),
  /** On the keys, seen from the front. Wrist at (0, -20). */
  keys: () => finger("M0 -20L0 0", 38) + finger("M-15 2L-20 20", 15) + finger("M-4 4L-6 26", 15) + finger("M8 4L9 26", 15) + finger("M18 2L23 19", 14) + crease("M-9 8L-11 20") + crease("M2 9L2 21") + crease("M13 8L15 20"),
  /** Closed round a handle that stands at (0, 0). Wrist at (34, 20). */
  grip: () => finger("M36 22L16 10", 38) + finger("M18 -16C4 -20 -8 -18 -14 -12", 17) + finger("M18 -1C4 -5 -10 -3 -16 3", 17) + finger("M18 14C4 11 -8 13 -13 18", 16) + crease("M12 -9C2 -12 -6 -10 -12 -5") + crease("M12 6C2 3 -6 5 -12 10"),
};

/** Ma: Asha's face with more years in it, grey at the parting, round glasses, a yellow sari over her shoulder. */
export function ma(f: Face = {}) {
  const t = (f.turn ?? 0) * 9;
  return `<g class="ma">` + fill("M-46 114C-78 134 -122 140 -146 172C-160 210 -156 330 -150 460L150 460C156 330 160 210 146 172C122 140 78 134 46 114Z", "var(--ma-1)")
    + fill("M-30 60L-34 122Q0 156 34 122L30 60Z", "var(--skin)") + fill("M-31 84C-10 112 14 108 31 90L32 100C14 124 -12 124 -31.500 108Z", "var(--skin-2)")
    + fill("M44 112C90 130 128 140 146 172C156 200 156 240 154 300L-60 460L-150 460C-140 380 -20 260 44 112Z", "var(--ma-2)") + line("M44 114C-16 262 -136 380 -148 456", 12, "var(--gold)") + line("M74 130C30 270 -60 370 -110 456M106 146C80 280 -10 380 -60 456", 3.5, "var(--ma-3)")
    + `<g transform="rotate(${f.tilt ?? 0} 0 90)"><circle cx="0" cy="-112" r="46" fill="var(--ma-hair)"/>`
    + fill("M-84 20C-104 -66 -58 -124 0 -124C66 -124 104 -66 86 20C82 40 70 44 60 40L-60 40C-72 44 -82 40 -84 20Z", "var(--ma-hair)")
    + `<ellipse cx="-76" cy="18" rx="11" ry="17" fill="var(--skin-2)"/><ellipse cx="77" cy="18" rx="11" ry="17" fill="var(--skin)"/><circle cx="-78" cy="38" r="6" fill="var(--gold)"/><circle cx="79" cy="38" r="6" fill="var(--gold)"/>`
    + fill("M-76 -26C-80 30 -70 66 -40 90C-18 106 16 106 38 90C68 66 80 30 76 -26C70 -96 -70 -96 -76 -26Z", "var(--skin)")
    + features({ ...f }) + line(`M${-40 + t} 50Q${-46 + t} 62 ${-38 + t} 74M${40 + t} 50Q${46 + t} 62 ${38 + t} 74`, 3, "var(--skin-2)") + `<circle cx="${t}" cy="-34" r="6" fill="#c0303a"/>`
    + `<g fill="#fff3" stroke="var(--hair)" stroke-width="4"><circle cx="${-33 + t}" cy="7" r="25"/><circle cx="${33 + t}" cy="7" r="25"/><path d="M${-8 + t} 4Q${t} -2 ${8 + t} 4M${-58 + t} 3L-76 -2M${58 + t} 3L76 -2" fill="none"/></g>`
    + fill("M0 -92C-14 -62 -58 -52 -76 -8C-82 6 -80 18 -82 26C-104 -70 -54 -126 0 -126C60 -126 106 -70 86 26C82 16 84 4 78 -10C62 -54 16 -62 0 -92Z", "var(--ma-hair)")
    + line("M0 -122C-2 -108 -1 -100 0 -92", 5, "var(--ma-grey)") + line("M-6 -106C-34 -86 -66 -70 -80 -24M8 -106C34 -88 66 -70 82 -26M-20 -120C-52 -108 -76 -84 -84 -50", 4, "var(--ma-grey)") + `</g></g>`;
}

/** Sam: short curls, freckles, a green hooded top. */
export function sam(f: Face = {}) {
  const t = (f.turn ?? 0) * 9;
  const curl = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}" fill="var(--hair)"/>`;
  return `<g class="sam">` + fill("M-60 92C-100 100 -120 130 -142 170C-156 210 -146 330 -142 460L142 460C146 330 156 210 142 170C120 130 100 100 60 92Z", "var(--sam-1)")
    + fill("M-72 96C-86 130 -54 168 0 170C54 168 86 130 72 96Z", "var(--sam-2)") + fill("M-28 60L-30 116Q0 146 30 116L28 60Z", "var(--skin)") + fill("M-29 84C-10 110 12 108 29 92L30 102C12 122 -12 122 -29.500 108Z", "var(--skin-2)")
    + line("M-26 158L-30 220M26 158L31 214", 5, "#fff") + line("M-50 270C-30 284 30 284 50 270", 4, "var(--sam-2)")
    + `<g transform="rotate(${f.tilt ?? 0} 0 90)">` + curl(-66, -36, 30) + curl(66, -36, 30)
    + `<ellipse cx="-74" cy="16" rx="12" ry="17" fill="var(--skin-2)"/><ellipse cx="74" cy="16" rx="12" ry="17" fill="var(--skin)"/>`
    + fill("M-73 -30C-76 26 -66 70 -34 92C-16 103 16 103 34 92C66 70 76 26 73 -30C68 -96 -68 -96 -73 -30Z", "var(--skin)") + features(f)
    + [[-52, 30], [-42, 36], [-34, 29], [36, 30], [45, 36], [54, 29]].map(([x, y]) => `<circle cx="${x + t}" cy="${y}" r="2.6" fill="var(--skin-2)"/>`).join("")
    + [[-58, -58, 26], [-34, -80, 30], [2, -92, 32], [36, -80, 30], [60, -56, 26], [-14, -64, 20], [22, -62, 19], [-46, -46, 17], [48, -44, 15]].map(([x, y, r]) => curl(x, y, r)).join("")
    + line("M-40 -92a16 16 0 0 1 22 -6M4 -106a18 18 0 0 1 24 4M40 -84a14 14 0 0 1 16 10M-20 -70a12 12 0 0 1 16 -4M-64 -62a12 12 0 0 1 10 -12", 4, "var(--hair-2)") + `</g></g>`;
}

/** Asha from behind, at the same size: hair, hoops, the plait down her back. */
export const ashaBack = (arms = "") => fill(torso, "var(--top)") + line(knit, 3, "var(--top-2)") + fill("M-34 60L-40 124Q0 142 40 124L34 60Z", "var(--skin-1)") + line("M-46 118Q0 146 46 118", 17, "var(--top-3)") + line("M-34 122l-3 9M-12 128v10M12 128v10M34 122l3 9", 2.5, "var(--top-2)") + arms
  + `<ellipse cx="-86" cy="14" rx="12" ry="18" fill="var(--skin-1)"/><ellipse cx="86" cy="14" rx="12" ry="18" fill="var(--skin)"/><circle cx="-89" cy="42" r="9" fill="none" stroke="var(--gold)" stroke-width="4"/><circle cx="89" cy="42" r="9" fill="none" stroke="var(--gold)" stroke-width="4"/>`
  + fill("M-88 0C-98 -86 -54 -134 0 -134S98 -86 88 0C84 50 46 84 16 112L-16 112C-46 84 -84 50 -88 0Z", "var(--hair)") + line("M18 -130C6 -100 4 -70 4 -40M-8 -112C-50 -84 -72 -30 -60 20M30 -108C62 -76 76 -30 62 20M-20 -70C-40 -30 -40 20 -20 70M26 -66C44 -30 42 20 22 70", 4, "var(--hair-2)") + at(0, 84, plait(6), 1.05);

// The one room: a window with the day in it, a kitchen shelf behind, a desk across the front. 1000 by 860.
import { at, fill, line } from "./people";
import { jar } from "./things";

export type Hour = "early" | "noon" | "late" | "dusk" | "night";
const sun: Record<Hour, string> = {
  early: `<circle cx="96" cy="206" r="34" fill="#ffd60a"/>`, noon: `<circle cx="250" cy="66" r="34" fill="#fff3b0"/>`, late: `<circle cx="270" cy="150" r="36" fill="#ffd60a"/>`,
  dusk: `<circle cx="230" cy="236" r="44" fill="#ffd9a8"/>`, night: `<path d="M236 46a42 42 0 1 0 38 62a34 34 0 0 1 -38 -62z" fill="#ffe9bd"/>` + [[60, 60], [130, 110], [300, 170], [90, 180], [180, 40], [310, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join(""),
};
export const skies: Record<Hour, [string, string, string, string]> = {
  early: ["#cfe9f8", "#9cc7c4", "#6fa58f", "#f3b9a2"], noon: ["#8fd2f2", "#9cd0a0", "#5fa873", "#f1a383"], late: ["#ffe0a3", "#c9b877", "#7e9a5b", "#e98d63"],
  dusk: ["#f58f5a", "#b5566a", "#6d3b5c", "#8b3f57"], night: ["#1d1a45", "#1a1536", "#120e28", "#17122f"],
};
/** What is outside, 340 by 360 from its top left: sky, far trees, a row of roofs. `lit` puts lights in the windows. */
export function view(h: Hour, more = "") {
  const [sky, far, near, roof] = skies[h];
  const lights = h === "night" || h === "dusk" ? [[36, 316], [62, 316], [180, 330], [212, 330], [292, 312]].map(([x, y]) => `<rect x="${x}" y="${y}" width="13" height="18" fill="#ffcf6b"/>`).join("") : "";
  return `<rect width="340" height="360" fill="${sky}"/>` + sun[h] + fill("M0 262C30 230 60 240 84 250C112 212 160 220 178 246C212 222 250 224 268 250C296 232 324 236 340 250V360H0Z", far)
    + fill("M0 300L48 262L104 300V360H0Z", roof) + fill("M140 312L198 274L252 312V360H140Z", roof) + fill("M262 296L306 262L352 296V360H262Z", roof) + fill("M100 360C92 318 104 292 122 286C144 292 154 322 146 360Z", near) + fill("M244 360C240 334 248 316 260 312C272 318 280 336 276 360Z", near) + lights + more;
}
let n = 0;
export function windowed(h: Hour, more = "", inner = view(h, more)) {
  const id = `w${n++}`;
  return `<g transform="translate(590 72)"><clipPath id="${id}"><rect width="340" height="360"/></clipPath><rect x="-18" y="-18" width="376" height="396" rx="6" fill="var(--frame)"/><g clip-path="url(#${id})">${inner}</g>`
    + fill("M164 0h12v360h-12zM0 128h340v10h-340z", "var(--frame)")
    + fill("M-52 -34C-40 90 -58 210 -78 396H6C18 240 34 110 30 -34Z", "var(--curtain)") + line("M-20 -30C-14 110 -30 250 -44 392M8 -30C8 100 -6 230 -16 392", 4, "var(--curtain-2)")
    + fill("M392 -34C380 90 398 210 418 396H334C322 240 306 110 310 -34Z", "var(--curtain)") + line("M360 -30C354 110 370 250 384 392M332 -30C332 100 346 230 356 392", 4, "var(--curtain-2)")
    + line("M-84 -36H424", 11, "var(--wood)") + fill("M-40 378h420v22h-420z", "var(--frame)") + fill("M-40 400h420v8h-420z", "var(--shade)") + `</g>`;
}
/** Sunlight on the wall, lying the way the window stands. */
export const patch = (d = "M60 640L300 180H520L280 640Z") => fill(d, "var(--patch)");
export function kitchen() {
  return fill("M96 372h252v14h-252z", "var(--wood)") + fill("M96 386h252v7h-252z", "var(--shade)") + jar(132, 372, "#e8742c", 74) + jar(192, 372, "#f6c945", 58) + jar(252, 372, "#6b8f3a", 82) + at(316, 372, fill("M-18 -46h36l-5 46h-26z", "var(--pot)"))
    + line("M100 440H340", 6, "var(--wood)") + at(128, 440, line("M0 0V62", 6, "var(--steel)") + fill("M-20 60h40q0 26 -20 26t-20 -26z", "var(--steel)")) + at(192, 440, line("M0 0V34", 7, "var(--steel)") + `<circle cx="0" cy="74" r="40" fill="var(--steel)"/><circle cx="0" cy="74" r="28" fill="var(--steel-2)"/>`) + at(262, 440, line("M0 0V84", 7, "var(--wood)") + `<ellipse cx="0" cy="92" rx="13" ry="20" fill="var(--wood)"/>`);
}
export const desk = (y = 640) => fill(`M-1600 ${y}H1400V${y + 30}H-1600Z`, "var(--desk)") + fill(`M-1600 ${y + 30}H1400V1400H-1600Z`, "var(--desk-2)") + line(`M-300 ${y + 13}H160M240 ${y + 17}H700M790 ${y + 12}H1100`, 2.5, "var(--desk-3)");

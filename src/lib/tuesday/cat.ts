// Biscuit. The closed eyes are the same two curves as doze's own sleeping faces.
import { fill, line } from "./people";
const stripe = (d: string, w = 7) => line(d, w, "var(--cat-2)");
const ear = (x: number, y: number, s: number, back = false) => `<path d="M${x - 23 * s} ${y + 40}L${x - 20 * s} ${y + 8}L${x - 6 * s} ${y - 24}Q${x + 2 * s} ${y - 28} ${x + 8 * s} ${y - 18}L${x + 24 * s} ${y + 12}V${y + 40}Z" fill="var(--cat)"/>${back ? "" : `<path d="M${x - 9 * s} ${y + 6}L${x - 3 * s} ${y - 14}L${x + 10 * s} ${y + 4}Z" fill="var(--cat-3)"/>`}`;
function face() {
  return ear(-32, -36, 1) + ear(32, -36, -1) + `<ellipse cx="0" cy="0" rx="56" ry="46" fill="var(--cat)"/><ellipse cx="0" cy="17" rx="30" ry="22" fill="var(--cat-w)"/>`
    + stripe("M0 -44v17M-17 -41l3 13M17 -41l-3 13") + stripe("M-54 -2l15 2M-51 12l13 -1M54 -2l-15 2M51 12l-13 -1", 5)
    + line("M-33 -4c4 9 17 9 21 0M12 -4c4 9 17 9 21 0", 5, "var(--hair)")
    + fill("M-7 8h14l-7 8z", "var(--cat-nose)") + line("M0 16v5M0 21q-7 7 -13 2M0 21q7 7 13 2", 3.5, "var(--hair)") + line("M-34 16l-26 -4M-34 21l-25 5M34 16l26 -4M34 21l25 5", 2, "var(--cat-w)");
}
/** Curled up asleep, about 260 wide, standing on y = 0. */
export const curled = () => `<g class="breathe">` + fill("M-128 -34C-134 -100 -70 -134 6 -132C86 -130 138 -92 134 -40C132 -8 104 0 60 0L-76 0C-108 0 -126 -10 -128 -34Z", "var(--cat)")
  + stripe("M-4 -130C-8 -112 -6 -98 0 -86M36 -128C32 -110 34 -96 42 -84M74 -116C68 -100 70 -88 78 -76M106 -92C98 -82 98 -72 104 -62") + `</g>`
  + fill("M132 -52C146 -14 120 2 78 2L-18 2C-44 2 -48 -32 -20 -32L62 -32C92 -32 104 -42 104 -60Z", "var(--cat)") + line("M102 -56C100 -40 88 -32 62 -32L-18 -32", 4, "var(--cat-2)") + fill("M-18 -32C-48 -32 -46 2 -18 2L2 2C-8 -8 -8 -22 2 -32Z", "var(--cat-w)") + stripe("M28 -4v-14M56 -4v-14M84 -4l-1 -14", 8)
  + `<g transform="translate(-72 -52) rotate(-9)">${face()}</g>`;
/** Sitting with its back to us, looking out, on y = 0. The tail hangs over the edge. */
export const sitting = () => fill("M-52 0C-70 -60 -40 -120 -24 -140L26 -140C44 -118 70 -60 54 0Z", "var(--cat)") + stripe("M-18 -116q18 8 36 0M-30 -88q30 12 60 0M-38 -58q38 14 76 0M-42 -28q42 14 86 0")
  + ear(-26, -186, .9, true) + ear(26, -186, -.9, true) + `<ellipse cx="0" cy="-154" rx="48" ry="42" fill="var(--cat)"/>` + stripe("M0 -194v20M-16 -190l2 16M16 -190l-2 16")
  + `<g class="tail">` + line("M38 -8C84 -6 82 40 62 62C52 74 60 88 72 84", 22, "var(--cat)") + line("M69 26l18 6M52 56l19 8", 7, "var(--cat-2)") + `</g>`;

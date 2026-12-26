// The colour of the room at each hour. The wall is also the colour of the page around the picture.
type Light = Record<string, string>;
const base: Light = {
  skin: "#b8754c", "skin-1": "#a9673f", "skin-2": "#8a4d2f", blush: "#c9604955", hair: "#28131d", "hair-2": "#553040", eye: "#fff6ec", iris: "#6b3a22", lip: "#8c3a35", mouth: "#6b2027", gold: "#ffd60a",
  top: "#5bb8e8", "top-2": "#3f97c8", "top-3": "#8fd2f2", "ma-1": "#0f6b52", "ma-2": "#f6c945", "ma-3": "#d9a11c", "ma-hair": "#3b2a33", "ma-grey": "#b9adb4", "sam-1": "#3f8f63", "sam-2": "#2f7350",
  cat: "#f3cf98", "cat-2": "#c98a48", "cat-3": "#e5a08a", "cat-w": "#fff6e6", "cat-nose": "#b05a50",
  mug: "#fff", "mug-2": "#e2d6d8", steam: "#ffffffb0", leaf: "#3f8f63", "leaf-2": "#2c6e4c", "leaf-3": "#79bb8c", pot: "#d9683c", "pot-2": "#bd5530", lap: "#4a3a48", "lap-2": "#5f4c5c", "lap-3": "#8d7a89",
  frame: "#fdf8f4", curtain: "#fff1de", "curtain-2": "#eed7bb", wood: "#8a5238", glass: "#ffffff8c", steel: "#8e8794", "steel-2": "#7a7380", desk: "#a05f3e", "desk-2": "#74402c", "desk-3": "#8a4f34", shade: "#1a101626", patch: "#ffffff2e",
};
const dim: Light = {
  skin: "#a3654f", "skin-1": "#824b3f", "skin-2": "#623430", blush: "#a0404a44", hair: "#170c16", "hair-2": "#3d2737", eye: "#dccfd6", iris: "#3f2620", lip: "#6a2a30", top: "#3b6fa5", "top-2": "#2a5480", "top-3": "#5688ba", gold: "#d9a62a",
  cat: "#cda27c", "cat-2": "#94613f", "cat-w": "#e6d3c4", "cat-3": "#a56a62", mug: "#b3a6bd", "mug-2": "#8f8299", leaf: "#2c5550", "leaf-2": "#20423f", "leaf-3": "#437068", pot: "#8b4640", "pot-2": "#743833", lap: "#2a1f33", "lap-2": "#3a2c44", "lap-3": "#594963",
  frame: "#6a587a", curtain: "#55436a", "curtain-2": "#453557", wood: "#4d2f38", glass: "#ffffff22", steel: "#4d4258", "steel-2": "#40364b", desk: "#59343c", "desk-2": "#3a2130", "desk-3": "#482a35", shade: "#0003", patch: "#fff0",
};
export const lights: Record<string, Light> = {
  early: { ...base, wall: "#b3bdea" }, mid: { ...base, wall: "#c9cdec" }, noon: { ...base, wall: "#dcd5e4", patch: "#ffffff40" }, late: { ...base, wall: "#d9b0b8", patch: "#ffe0a340" },
  dusk: { ...base, wall: "#a5506a", patch: "#ffb06b40", skin: "#b06a4c", top: "#4d9fce", "top-2": "#3680ad", frame: "#e8c3bd", curtain: "#d68f86", "curtain-2": "#bd736f", mug: "#f3dcd8", "mug-2": "#d3b2b4", desk: "#8d4c40", "desk-2": "#5f2f33", "desk-3": "#783e39" },
  night: { ...base, ...dim, wall: "#2f2140" },
  a1: { ...base, wall: "#f7b85f", patch: "#fff3d066" }, a2: { ...base, wall: "#ffc772", patch: "#fff3d080" }, a3: { ...base, wall: "#fbb55a", patch: "#ffe9a866" }, a4: { ...base, wall: "#f0a24b", patch: "#ffd9a866", curtain: "#ffe3bd", "curtain-2": "#eec48c" },
  a5: { ...base, wall: "#eb9440", patch: "#ffd9a840", frame: "#fbe6cf", curtain: "#ffd9a8", "curtain-2": "#e9b571" },
};
/** What a light changes from the daylight every picture starts with. */
export const daylight = Object.entries(base).map(([k, v]) => `--${k}:${v}`).join(";");
export const differs = (name: string) => Object.entries(lights[name]).filter(([k, v]) => base[k] !== v).map(([k, v]) => `--${k}:${v}`).join(";");

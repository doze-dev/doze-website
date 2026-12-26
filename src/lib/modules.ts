// Helpers over the registry's modules, and the check that each module's words (src/data/modules) match what it accepts.
import data from "../data/generated/modules.json";
import { guides, type Part } from "../data/modules";

export type Arg = { name: string; type: string; required: boolean; default: string | null; desc: string };
export type Block = { name: string; labelled: boolean; repeated: boolean; desc: string; args: Arg[]; blocks: Block[] };
export type Module = Omit<(typeof data.modules)[number], "schema"> & { schema: { args: Arg[]; blocks: Block[] } };
export const modules = data.modules as unknown as Module[];

export const newestFirst = (vs: Module["versions"]) => [...vs].sort((a, b) => {
  const [x, y] = [a, b].map((v) => v.version.split(".").map(Number));
  return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
});

export const systems: Record<string, string> = {
  "aarch64-apple-darwin": "Mac (Apple silicon)",
  "aarch64-unknown-linux-gnu": "Linux (arm64)",
  "x86_64-unknown-linux-gnu": "Linux (x86-64)",
};

const parts = (name: string): Part[] => guides[name].groups.flatMap((g) => g.parts);
for (const m of modules) {
  if (!guides[m.name]) throw new Error(`src/data/modules: nothing about the module ${m.name}`);
  const said = parts(m.name).filter((p) => p.block).map((p) => p.id);
  const there = m.schema.blocks.map((b) => b.name);
  const wrong = [...said.filter((x) => !there.includes(x)), ...there.filter((x) => !said.includes(x))];
  if (wrong.length) throw new Error(`src/data/modules/${m.name}.ts and the released module differ on: ${wrong.join(", ")}`);
}
/** What a setting does, in our words where we have some. `path` is `block.setting`, or the setting alone at the top. */
export const about = (module: string, path: string, desc: string) => guides[module].args[path] ?? desc;

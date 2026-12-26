// The recipes are doze-examples' own: this copies the ones that passed their last try from there into src/recipes and
// public/media/recipes. Nothing in those two folders is written by hand.
//
//   bun run recipes [FOLDER]   from FOLDER, or the doze-examples beside this repository
//   bun run recipes --check    fails when the copy is behind doze-examples' main on GitHub
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { $, Glob } from "bun";

/** What this needs of doze-examples' own recipes/runner/recipe.ts. */
type Recipes = {
  recipes(): { name: string; dir: string; front: { held?: string; files?: string[]; picture?: string; ways: { way: string }[] } }[];
  tried(): Record<string, { print: string }>;
  print(r: ReturnType<Recipes["recipes"]>[number]): string;
  hclOf(way: string): string;
};

const site = resolve(import.meta.dir, "..");
const parts = ["src/recipes", "public/media/recipes"];

async function copy(examples: string, to: string): Promise<{ listed: string[]; left: string[] }> {
  const from = join(resolve(examples), "recipes");
  const { hclOf, print, recipes, tried } = (await import(join(from, "runner/recipe.ts"))) as Recipes;
  for (const p of parts) rmSync(join(to, p), { recursive: true, force: true });
  const put = (file: string, as: string) => (mkdirSync(dirname(join(to, as)), { recursive: true }), cpSync(file, join(to, as)));
  const passed = tried();
  const listed: string[] = [];
  const left: string[] = [];
  for (const r of recipes()) {
    if (r.front.held || passed[r.name]?.print !== print(r)) {
      left.push(`${r.name}: ${r.front.held ?? (passed[r.name] ? "changed since it was last tried" : "never tried")}`);
      continue;
    }
    listed.push(r.name);
    for (const f of ["recipe.md", ...r.front.ways.map((w) => hclOf(w.way)), ...(r.front.files ?? [])]) put(join(r.dir, f), `src/recipes/${r.name}/${f}`);
    if (r.front.picture) put(join(r.dir, "picture.webp"), `public/media/recipes/${r.name}.webp`);
  }
  put(join(from, "tried.json"), "src/recipes/tried.json");
  return { listed, left };
}

const files = (root: string) => parts.flatMap((p) => (existsSync(join(root, p)) ? [...new Glob("**/*").scanSync({ cwd: join(root, p), dot: true })].map((f) => join(p, f)) : [])).filter((f) => !f.endsWith(".DS_Store")).sort();

const arg = process.argv[2];
if (arg !== "--check") {
  const { listed, left } = await copy(arg ?? join(site, "../doze-examples"), site);
  console.log(`recipes: ${listed.length} copied: ${listed.join(", ")}`);
  for (const l of left) console.log(`  not listed: ${l}`);
} else {
  const work = mkdtempSync(join(tmpdir(), "recipes-"));
  try {
    const got = await fetch("https://codeload.github.com/doze-dev/doze-examples/tar.gz/refs/heads/main");
    if (!got.ok) throw new Error(`GitHub answered ${got.status} for doze-examples`);
    await Bun.write(join(work, "main.tar.gz"), got);
    await $`tar -xzf main.tar.gz`.cwd(work);
    await copy(join(work, "doze-examples-main"), join(work, "new"));
    const [ours, theirs] = [files(site), files(join(work, "new"))];
    const differ = [...new Set([...ours, ...theirs])].filter((f) => !ours.includes(f) || !theirs.includes(f) || !readFileSync(join(site, f)).equals(readFileSync(join(work, "new", f))));
    if (differ.length) {
      console.error(`recipes: behind doze-examples in ${differ.length} files; run \`bun run recipes\` and commit:\n  ${differ.slice(0, 10).join("\n  ")}`);
      process.exitCode = 1;
    } else console.log(`recipes: the same as doze-examples (${ours.length} files)`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

// What a released module says about itself: its file is fetched from where the registry's index says, checked against the
// index's sum, and asked (`--describe`). The answer is doze's own (doze-module-proto, msg/hello.rs: Manifest, field 11 is
// the schema); this keeps the part the module's pages show, blocks inside blocks included.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cbor } from "./cbor";

export type Arg = { name: string; type: string; required: boolean; default: string | null; desc: string };
export type Block = { name: string; labelled: boolean; repeated: boolean; desc: string; args: Arg[]; blocks: Block[] };
type Raw = any[];
const types = ["text", "number", "true or false"];
const type = ([kind, of]: Raw): string => types[kind] ?? (kind === 3 ? `list of ${type(of[0])}` : kind === 4 ? "map" : "anything");
const value = (v: Raw | null) => (v?.[1]?.[0] === undefined || v[1][0] === null ? null : String(v[1][0]));
const args = (as: Raw[]): Arg[] => as.map(([name, t, required, d, desc]) => ({ name, type: type(t), required, default: value(d), desc }));
const blocks = (bs: Raw[]): Block[] => bs.map(([name, labels, repeated, desc, s]) => ({ name, labelled: labels.length > 0, repeated, desc, args: args(s[0]), blocks: blocks(s[1]) }));

const target = `${process.arch === "arm64" ? "aarch64" : "x86_64"}-${process.platform === "darwin" ? "apple-darwin" : "unknown-linux-gnu"}`;
export async function describe(name: string, artifacts: Record<string, { url: string; sha256: string }>): Promise<{ args: Arg[]; blocks: Block[] }> {
  const a = artifacts[target];
  if (!a) throw new Error(`the module ${name} has no file for ${target}`);
  const file = new Uint8Array(await (await fetch(a.url)).arrayBuffer());
  const sum = new Bun.CryptoHasher("sha256").update(file).digest("hex");
  if (sum !== a.sha256) throw new Error(`the module ${name}: its file's sum is ${sum}, not the index's ${a.sha256}`);
  const dir = mkdtempSync(join(tmpdir(), "doze-describe-"));
  try {
    await Bun.write(join(dir, "m.tar.gz"), file);
    if (Bun.spawnSync(["tar", "xzf", "m.tar.gz"], { cwd: dir }).exitCode) throw new Error(`the module ${name} does not unpack`);
    const p = Bun.spawnSync([join(dir, "bin", `${name}-plugin`), "--describe"], { cwd: dir, env: { HOME: dir } });
    if (p.exitCode) throw new Error(`the module ${name} --describe: ${p.stderr}`);
    const schema = (cbor(new Uint8Array(p.stdout)) as Raw)[11];
    return { args: args(schema[0]), blocks: blocks(schema[1]) };
  } finally {
    rmSync(dir, { recursive: true });
  }
}

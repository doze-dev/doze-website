// Gathers every fact the site shows from where it is true, into src/data/generated/*.json:
//   aws.json      doze-cloud's docs/aws/COMPATIBILITY.md (its summary table and one section per API)
//   broker.json   doze-broker's docs/kafka/benchmarks.md and compatibility.md (the tables, as rows)
//   containers.json doze-containers' docs/port/containers/COMPATIBILITY.md on origin/main (its summary and refusals)
//   modules.json  doze-registry's registry/doze/<name>/meta.yaml on origin/main
//   market.json   the Market stack's real `doze up` and `doze status` of 2026-12-06 (proof/rename-market-2026-12-06)
// The site's build fails if a source is missing, rather than publish a page without its facts.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parse as yaml } from "yaml";
import { describe } from "./describe";

const root = resolve(import.meta.dir, "..");
const dev = resolve(root, "..");
const out = join(root, "src/data/generated");
mkdirSync(out, { recursive: true });
const read = (p: string) => readFileSync(join(dev, p), "utf8");
const write = (name: string, value: unknown) => writeFileSync(join(out, name), `${JSON.stringify(value, null, 2)}\n`);
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// A markdown pipe table starting at the first line that begins with "|" after `from`.
function table(lines: string[], from = 0): { head: string[]; rows: string[][]; end: number } {
  let i = from;
  while (i < lines.length && !lines[i].startsWith("|")) i++;
  const cells = (l: string) =>
    l
      .replace(/^\||\|$/g, "")
      .split("|")
      .map((c) => c.trim());
  const head = cells(lines[i]);
  const rows: string[][] = [];
  i += 2;
  while (i < lines.length && lines[i].startsWith("|")) rows.push(cells(lines[i++]));
  return { head, rows, end: i };
}

// --- doze-cloud: AWS compatibility -------------------------------------------------------------------------------
{
  const md = read("doze-cloud/docs/aws/COMPATIBILITY.md");
  const lines = md.split("\n");
  const sum = table(lines, lines.indexOf("## Summary"));
  const num = (s: string) => Number(s.replace(/[^0-9]/g, "")) || 0;
  const sections = new Map<string, string>();
  const heads = lines.flatMap((l, i) => (l.startsWith("## ") ? [i] : []));
  heads.forEach((h, k) => sections.set(lines[h].slice(3).trim(), lines.slice(h + 1, heads[k + 1] ?? lines.length).join("\n").trim()));
  // By the column's name: the table has gained columns before.
  const col = (r: string[], name: string) => {
    const i = sum.head.indexOf(name);
    if (i < 0) throw new Error(`doze-cloud's COMPATIBILITY.md summary has no column "${name}"`);
    return r[i];
  };
  const apis = sum.rows.map((r) => {
    const [api, built, checks, matches, notRecorded] = ["API", "Built", "Recorded checks", "Matches AWS", "Not yet recorded"].map((n) => col(r, n));
    const [b, total] = built.split(" of ").map(num);
    return {
      api,
      slug: slug(api),
      built: b,
      total,
      accepted: num(col(r, "Accepted, not active")),
      refused: num(col(r, "Refused")),
      checks: checks === "—" ? null : num(checks),
      matches: matches === "—" ? null : num(matches.split("(")[0]),
      notRecorded: notRecorded === "—" ? null : num(notRecorded),
      section: sections.get(api) ?? "",
    };
  });
  write("aws.json", { source: "doze-dev/doze-cloud docs/aws/COMPATIBILITY.md", everywhere: sections.get("Everywhere") ?? "", apis });
}

// --- doze-broker: benchmarks and versions ------------------------------------------------------------------------
{
  const bench = read("doze-broker/docs/kafka/benchmarks.md").split("\n");
  const groups = ["## At rest", "## Moving data", "## Under a workload"].map((h) => {
    const t = table(bench, bench.indexOf(h));
    return { title: h.slice(3), rows: t.rows.map(([what, broker, kafka]) => ({ what, broker: broker.replace(/\*\*/g, ""), kafka })) };
  });
  const intro = bench.slice(2, bench.indexOf("## At rest")).join(" ").replace(/\s+/g, " ").trim();
  const caveat = bench.find((l) => l.startsWith("Not everything favours")) ?? "";
  const compat = read("doze-broker/docs/kafka/compatibility.md").split("\n");
  const v = table(compat, compat.indexOf("## Which Kafka it stands for"));
  const serves = table(compat, compat.indexOf("## What it serves"));
  const heads = compat.flatMap((l, i) => (l.startsWith("## ") ? [i] : []));
  const sections: Record<string, string> = {};
  heads.forEach((h, k) => {
    sections[compat[h].slice(3).trim()] = compat.slice(h + 1, heads[k + 1] ?? compat.length).join("\n").trim();
  });
  const afterVersions = sections["Which Kafka it stands for"].split("\n").filter((l) => !l.startsWith("|")).join("\n").trim();
  write("broker.json", {
    source: "doze-dev/doze-broker docs/kafka",
    method: intro,
    caveat,
    groups,
    versions: v.rows.map(([flag, standsFor, recorded]) => ({ flag: flag.replace(/`/g, ""), standsFor, recorded })),
    versionNotes: afterVersions.replace(/^`--kafka-version` picks[^\n]*\n?/, "").trim(),
    serves: serves.rows.map(([area, apis]) => ({ area, apis })),
    differs: sections["Where it differs from Apache Kafka"] ?? "",
    notSupported: sections["Not supported"] ?? "",
    clients: sections["Clients it is tested with"] ?? "",
    intro: compat.slice(1, heads[0]).join("\n").trim(),
  });
}

// --- doze-containers: Docker's Engine API ---------------------------------------------------------------------------
{
  const p = Bun.spawnSync(["git", "-C", join(dev, "doze-containers"), "show", "origin/main:docs/port/containers/COMPATIBILITY.md"]);
  if (p.exitCode !== 0) throw new Error(`doze-containers' COMPATIBILITY.md: ${p.stderr}`);
  const lines = p.stdout.toString().split("\n");
  const areas = table(lines, lines.indexOf("## Summary")).rows.map(([area, ...n]) => {
    const [operations, built, asDocker, refused] = n.map((c) => Number(c.replace(/\*/g, "")));
    return { area: area.replace(/\*/g, "").replace(/\[([^\]]+)\]\([^)]*\)/, "$1"), operations, built, asDocker, refused };
  });
  const all = areas.pop();
  if (all?.area !== "All") throw new Error("doze-containers' COMPATIBILITY.md: the summary's last row is not All");
  // Each refused operation, with the engine's own words for it.
  const refused = lines.flatMap((l) => {
    const m = l.match(/^\| `([^`]+)`[^|]*\| Refused \| 501 (.+?) \|$/);
    // A row with a note after the answer is a call Docker keeps out of its specification: not among the 107.
    return m && !m[2].includes(" | ") ? [{ call: m[1], says: m[2].replace("Doze Containers does not", "doze does not") }] : [];
  });
  if (refused.length !== all.refused) throw new Error(`doze-containers' COMPATIBILITY.md refuses ${all.refused}, but ${refused.length} rows were read`);
  write("containers.json", { source: "doze-dev/doze-containers docs/port/containers/COMPATIBILITY.md", all, areas, refused });
}

// --- doze-registry: modules ---------------------------------------------------------------------------------------
{
  const reg = join(dev, "doze-registry");
  const git = (...args: string[]) => {
    const p = Bun.spawnSync(["git", "-C", reg, ...args]);
    if (p.exitCode !== 0) throw new Error(`git ${args.join(" ")}: ${p.stderr}`);
    return p.stdout.toString();
  };
  git("fetch", "-q", "origin", "main");
  const names = git("ls-tree", "--name-only", "origin/main", "registry/doze/")
    .trim()
    .split("\n")
    .map((p) => p.split("/").at(-1) as string)
    .filter((n) => n && !n.includes("."));
  const modules = await Promise.all(names.map(async (name) => {
    const meta = yaml(git("show", `origin/main:registry/doze/${name}/meta.yaml`));
    // The signed index is published, not committed: read it where doze reads it.
    const res = await fetch(`https://registry.doze-dev.com/doze/${name}/index.yaml`);
    if (!res.ok) throw new Error(`registry index for ${name}: HTTP ${res.status}`);
    const idx = yaml(await res.text()) ?? {};
    const releases = Object.entries(idx.releases ?? {}) as [string, { engines?: string[]; doze?: string; artifacts?: Record<string, { url: string; sha256: string }> }][];
    const versions = releases.map(([v, r]) => ({ version: v, engines: r.engines ?? [], doze: r.doze ?? null, systems: Object.keys(r.artifacts ?? {}).sort() }));
    const newest = releases.map(([v]) => v).sort(Bun.semver.order).at(-1) as string;
    return {
      name,
      schema: await describe(name, idx.releases[newest].artifacts),
      title: meta.title,
      tagline: meta.tagline,
      category: meta.category,
      description: meta.description,
      port: meta.port,
      // The registry's examples still open with the old block form (`postgres "app" {`), which doze now refuses
      // ("a module block starts with `module`", checked with doze lint on 2026-12-06). Shown as doze reads them until
      // the registry's meta.yaml files are fixed.
      example: String(meta.example).replace(new RegExp(`^${name} "`), `module ${name} "`),
      homepage: meta.homepage ?? null,
      clientProgram: meta.client?.program ?? null,
      detect: meta.detect ?? {},
      versions,
    };
  }));
  write("modules.json", { source: "doze-dev/doze-registry registry/doze/*/meta.yaml (main)", modules });
}

// --- Market: one real run ------------------------------------------------------------------------------------------
{
  const proof = "proof/rename-market-2026-12-06";
  const up = read(`${proof}/up.txt`);
  const wake = new Map<string, string>();
  for (const m of up.matchAll(/✓ (\S+) awake in (\S+)/g)) wake.set(m[1], m[2]);
  const services: { name: string; kind: string; engine: string; mem: string; held: string; wake: string | null }[] = [];
  let kind = "";
  for (const l of read(`${proof}/status-after.txt`).split("\n")) {
    if (/^(Modules|Services|Apps|Tasks)$/.test(l.trim())) kind = l.trim();
    const m = l.match(/^\s+[●○·]\s+(\S+)\s+(.+?)\s{2,}(awake|dozing|asleep)\s+(\S+)\s+(\S+)\s+(\S+)/);
    if (!m || kind === "Tasks") continue;
    services.push({ name: m[1], kind, engine: m[2].trim(), mem: m[6], held: (l.match(/held by (.+)$/)?.[1] ?? "").trim(), wake: wake.get(m[1]) ?? null });
  }
  const resident = read(`${proof}/status-after.txt`).match(/(\d+) awake · (\d+M) resident/);
  write("market.json", {
    source: "doze up and doze status of the Market example, 2026-12-06, one Mac (proof/rename-market-2026-12-06)",
    date: "2026-12-06",
    awake: resident ? Number(resident[1]) : services.length,
    resident: resident?.[2] ?? null,
    // That day Postgres and Valkey were still modules; Market has run them as shared containers since 2026-12-25.
    services,
  });
}
console.log("sources: aws.json broker.json containers.json modules.json market.json written");

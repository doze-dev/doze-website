// Writes src/data/releases.json: the version and the checksums of what people can download today, read from the
// releases on GitHub. Run it (`bun run releases`) after a release, then publish the site.
import { $ } from "bun";

const tools = {
  "doze-containers": { repo: "doze-dev/doze-containers", tag: /^engine\/v(\d+\.\d+\.\d+)$/, sums: "SHA256SUMS",
    files: (v: string) => ({ "darwin-arm64": `doze-containers-${v}-darwin-arm64.tar.gz`, "linux-arm64": `doze-containers-${v}-linux-arm64.tar.gz`, "linux-x86_64": `doze-containers-${v}-linux-x86_64.tar.gz` }) },
  "doze-broker": { repo: "doze-dev/doze-broker", tag: /^module\/kafka\/v(\d+\.\d+\.\d+)$/, sums: "checksums.txt",
    files: (v: string) => ({ "darwin-arm64": `doze-broker_${v}_darwin_arm64.tar.gz`, "linux-arm64": `doze-broker_${v}_linux_arm64.tar.gz`, "linux-x86_64": `doze-broker_${v}_linux_amd64.tar.gz`, "windows-x86_64": `doze-broker_${v}_windows_amd64.zip` }) },
  "doze-cloud": { repo: "doze-dev/doze-cloud", tag: /^module\/aws\/v(\d+\.\d+\.\d+)$/, sums: "checksums.txt",
    files: (v: string) => ({ "darwin-arm64": `doze-cloud_${v}_darwin_arm64.tar.gz`, "linux-arm64": `doze-cloud_${v}_linux_arm64.tar.gz`, "linux-x86_64": `doze-cloud_${v}_linux_amd64.tar.gz` }) },
};
const newer = (a: string, b: string) => Bun.semver.order(b, a);
const out: Record<string, unknown> = {};
for (const [name, t] of Object.entries(tools)) {
  const tags: string[] = await $`gh api repos/${t.repo}/releases?per_page=50 --jq ${"[.[] | select(.draft or .prerelease | not) | .tag_name]"}`.json();
  const version = tags.flatMap((x) => t.tag.exec(x)?.[1] ?? []).sort(newer)[0];
  const tag = tags.find((x) => t.tag.exec(x)?.[1] === version);
  if (!version || !tag) throw new Error(`${name}: no release found`);
  const base = `https://github.com/${t.repo}/releases/download/${tag}`;
  const sums = await (await fetch(`${base}/${t.sums}`)).text();
  const files = Object.fromEntries(Object.entries(t.files(version)).map(([system, file]) => {
    const sha256 = sums.split("\n").map((l) => l.trim().split(/\s+/)).find(([, f]) => f === file)?.[0];
    if (!/^[0-9a-f]{64}$/.test(sha256 ?? "")) throw new Error(`${name}: no checksum for ${file}`);
    return [system, { file, sha256 }];
  }));
  out[name] = { version, base, files };
}
await Bun.write("src/data/releases.json", JSON.stringify(out, null, 2) + "\n");
console.log(Object.entries(out).map(([n, r]) => `${n} ${(r as { version: string }).version}`).join("\n"));

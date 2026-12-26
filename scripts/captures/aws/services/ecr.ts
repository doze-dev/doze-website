// ECR: the images of the shop's services, pushed through the registry API as `docker push` does. The layers are filler of real sizes.
import { createHash, randomBytes } from "node:crypto";
import type { Aws } from "../client";
import { type Shot, scrollTo } from "../shot";

const digest = (bytes: Uint8Array) => `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
const MB = 1_048_576;
const REPOS: [name: string, layerMb: number, tags: string[][]][] = [
  ["market/web", 9.4, [["2.14.0"], ["2.14.1"], ["2.15.0"], ["2.15.1", "stable"], ["2.16.0", "latest"]]],
  ["market/orders", 6.1, [["1.31.0"], ["1.32.0", "stable"], ["1.33.0", "latest"]]],
  ["market/packing", 14.8, [["0.9.4"], ["0.9.5", "latest"]]],
  ["market/couriers", 11.2, [["1.7.2", "latest"]]],
  ["market/payments", 5.3, [["3.2.0"], ["3.2.1", "latest"]]],
  ["market/base-node", 0, [["22-slim"]]],
];

export async function seed(aws: Aws): Promise<void> {
  const token = (await aws.json("ecr", "GetAuthorizationToken")).authorizationData[0].authorizationToken as string;
  const auth = { authorization: `Basic ${token}` };
  const base = randomBytes(Math.round(28.6 * MB));
  for (const [repositoryName, mb, images] of REPOS) {
    const { repository } = await aws.json("ecr", "CreateRepository", { repositoryName, imageScanningConfiguration: { scanOnPush: true }, tags: [{ Key: "app", Value: "market" }] });
    const uri = repository.repositoryUri as string;
    const path = `/v2${uri.slice(uri.indexOf("/"))}`;
    const blob = async (bytes: Uint8Array) => {
      const d = digest(bytes);
      const r = await aws.raw(`${path}/blobs/uploads/?digest=${d}`, { method: "POST", headers: auth, body: bytes as BodyInit });
      if (r.status !== 201) throw new Error(`push of ${repositoryName}: ${r.status} ${await r.text()}`);
      return { digest: d, size: bytes.length };
    };
    const first = await blob(base);
    for (const [i, tags] of images.entries()) {
      const config = await blob(new TextEncoder().encode(JSON.stringify({ architecture: "arm64", os: "linux", config: { Env: ["NODE_ENV=production"], Cmd: ["node", "server.js"] }, created: new Date(Date.now() - (images.length - i) * 86_400_000 * 6).toISOString() })));
      const layers = [first, ...(mb ? [await blob(randomBytes(Math.round((mb + i * 0.3) * MB)))] : [])];
      const manifest = JSON.stringify({ schemaVersion: 2, mediaType: "application/vnd.oci.image.manifest.v1+json", config: { mediaType: "application/vnd.oci.image.config.v1+json", ...config }, layers: layers.map((l) => ({ mediaType: "application/vnd.oci.image.layer.v1.tar+gzip", ...l })) });
      for (const tag of tags) {
        const r = await aws.raw(`${path}/manifests/${tag}`, { method: "PUT", headers: { ...auth, "content-type": "application/vnd.oci.image.manifest.v1+json" }, body: manifest });
        if (r.status !== 201) throw new Error(`${repositoryName}:${tag}: ${r.status} ${await r.text()}`);
      }
    }
    if (repositoryName !== "market/web") await aws.json("ecr", "PutLifecyclePolicy", { repositoryName, lifecyclePolicyText: JSON.stringify({ rules: [{ rulePriority: 1, description: "Keep the last ten", selection: { tagStatus: "any", countType: "imageCountMoreThan", countNumber: 10 }, action: { type: "expire" } }] }) });
  }
}

export const shots: Shot[] = [
  { file: "aws-ecr", path: `/resources/ecr/repositories/${encodeURIComponent("market/web")}`, before: (page) => scrollTo(page, "Details") },
];

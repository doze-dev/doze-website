// https://doze-dev.com/install.sh: src/install.sh with today's versions and checksums in it.
import script from "../install.sh?raw";
import releases from "../data/releases.json";

const cases = Object.entries(releases).flatMap(([tool, r]) =>
  Object.entries(r.files).filter(([system]) => !system.startsWith("windows")).map(([system, f]) =>
    `    ${tool}-${system})\n      version=${r.version}\n      sha256=${f.sha256}\n      url=${r.base}/${f.file} ;;`));

export const GET = () => new Response(script.replace("@RELEASES@", () => cases.join("\n")), { headers: { "content-type": "text/plain; charset=utf-8" } });

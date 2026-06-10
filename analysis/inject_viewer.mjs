import fs   from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tplPath   = String.raw`C:\Users\MY PC\.claude\plugins\cache\claude-plugins-official\code-modernization\unknown\assets\topology-viewer.html`;
const outDir    = __dirname;

const tpl    = fs.readFileSync(tplPath, "utf8");
const marker = "/*__TOPOLOGY_DATA__*/ null";

if (!tpl.includes(marker)) {
  console.error(`ERROR: injection marker not found in ${tplPath}`);
  process.exit(1);
}

const data = JSON.stringify(JSON.parse(fs.readFileSync(path.join(outDir, "topology.json"), "utf8")));
fs.writeFileSync(
  path.join(outDir, "TOPOLOGY.html"),
  tpl.replace(marker, "/*__TOPOLOGY_DATA__*/ " + data),
  "utf8"
);
console.log(`wrote ${path.join(outDir, "TOPOLOGY.html")}`);

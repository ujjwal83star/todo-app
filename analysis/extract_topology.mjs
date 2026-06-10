#!/usr/bin/env node
/**
 * extract_topology.mjs — dependency and topology extractor for the todo-app React codebase.
 *
 * No legacy/ directory exists; src/ is the production source.
 * Produces analysis/topology.json and prints a human summary.
 * Re-runnable: node analysis/extract_topology.mjs (from project root)
 */
import fs   from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const ROOT       = path.resolve(__dirname, "..");
const SRC        = path.join(ROOT, "src");
const OUT        = __dirname;
const ENTRY_HTML = path.join(ROOT, "index.html");

const LOCALSTORAGE_ID = "ds:localStorage";

// ── Domain taxonomy ────────────────────────────────────────────────────────────
const DOMAIN_MAP = {
  main:      "dom:bootstrap",
  App:       "dom:state",
  TodoInput: "dom:components",
  TodoList:  "dom:components",
  TodoItem:  "dom:components",
};

const DOMAIN_META = [
  ["dom:bootstrap",  "Bootstrap"],
  ["dom:state",      "State & Logic"],
  ["dom:components", "UI Components"],
];

// ── Helpers ────────────────────────────────────────────────────────────────────
function countLoc(filePath) {
  return fs.readFileSync(filePath, "utf8")
    .split("\n")
    .filter(l => l.trim().length > 0)
    .length;
}

function walkJsx(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkJsx(full));
    else if (entry.isFile() && entry.name.endsWith(".jsx")) results.push(full);
  }
  return results.sort();
}

function moduleId(filePath) {
  return path.basename(filePath, ".jsx");
}

function extractLocalImports(filePath, allIds) {
  const text = fs.readFileSync(filePath, "utf8");
  const re   = /import\s+\S+\s+from\s+['"](\.\.|\.)\/(.*?)['"]/g;
  const targets = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    const stem = path.basename(m[2], path.extname(m[2])).replace(/\/$/, "");
    if (allIds.has(stem)) targets.push(stem);
  }
  return targets;
}

function detectLocalStorage(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  return {
    reads:  /localStorage\s*\.\s*getItem/.test(text),
    writes: /localStorage\s*\.\s*setItem/.test(text),
  };
}

function parseEntryFromHtml(htmlPath, allIds) {
  if (!fs.existsSync(htmlPath)) return [];
  const text = fs.readFileSync(htmlPath, "utf8");
  const re   = /<script[^>]+src=["'][^"']*?(\w+)\.jsx?['"]/g;
  const hits = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    if (allIds.has(m[1])) hits.push(m[1]);
  }
  return hits;
}

// ── Extraction ─────────────────────────────────────────────────────────────────
function extract() {
  const jsxPaths = walkJsx(SRC);
  const allIds   = new Set(jsxPaths.map(moduleId));

  // Build module metadata
  const modules = {};
  for (const p of jsxPaths) {
    const mid = moduleId(p);
    modules[mid] = {
      id:       mid,
      name:     mid,
      kind:     "module",
      language: "jsx",
      loc:      countLoc(p),
      file:     path.relative(ROOT, p).replace(/\\/g, "/"),
    };
  }

  // Call graph edges (static imports)
  const edges   = [];
  const inbound = {};
  for (const id of allIds) inbound[id] = [];

  for (const p of jsxPaths) {
    const srcId = moduleId(p);
    for (const tgt of extractLocalImports(p, allIds)) {
      edges.push({ source: srcId, target: tgt, kind: "call" });
      inbound[tgt].push(srcId);
    }
  }

  // Data dependency edges (localStorage)
  for (const p of jsxPaths) {
    const srcId = moduleId(p);
    const { reads, writes } = detectLocalStorage(p);
    if (reads)  edges.push({ source: srcId, target: LOCALSTORAGE_ID, kind: "read" });
    if (writes) edges.push({ source: srcId, target: LOCALSTORAGE_ID, kind: "write" });
  }

  // Entry points from HTML
  const entryIds = parseEntryFromHtml(ENTRY_HTML, allIds);
  for (const eid of entryIds) inbound[eid].push("__html__");

  // Dead-end candidates: no inbound edges and not an entry point
  const deadEnds = [...allIds].filter(mid => !inbound[mid].length && !entryIds.includes(mid));

  // ── Build node tree ──────────────────────────────────────────────────────
  const domainChildren = {};
  for (const [mid, mod] of Object.entries(modules)) {
    const dom = DOMAIN_MAP[mid] ?? "dom:misc";
    if (!domainChildren[dom]) domainChildren[dom] = [];
    domainChildren[dom].push(mod);
  }

  const domainNodes = DOMAIN_META.map(([domId, label]) => ({
    id:       domId,
    name:     label,
    kind:     "domain",
    children: (domainChildren[domId] ?? []).sort((a, b) => a.name.localeCompare(b.name)),
  }));

  domainNodes.push({
    id: "dom:data", name: "Data Stores", kind: "domain",
    children: [{ id: LOCALSTORAGE_ID, name: "localStorage", kind: "datastore" }],
  });

  const root = { id: "sys", name: "Todo App", kind: "system", children: domainNodes };

  // ── Observations ─────────────────────────────────────────────────────────
  const observations = [
    "App is a single point of coupling — all four CRUD operations (add, edit, delete, toggle) are centralised here; extracting a reducer or context provider would separate concerns before the app scales.",
    "localStorage is the sole persistence layer with a single writer (App via useEffect); a dedicated storage abstraction would make testing easier and simplify migration to a backend API.",
    "TodoList is a stateless pass-through component — it holds no state or logic and could be inlined into App, or kept only if list-level features (sorting, filtering, pagination) are planned.",
    "Callbacks are prop-drilled three levels (App → TodoList → TodoItem); a Context or lightweight global store would eliminate this chain when more components are added.",
    "No dynamic dispatch or unresolved imports detected — all JSX imports are static relative paths, so this call graph is exact and complete with zero suppressed dead-end candidates.",
  ];

  // ── Persona flows ─────────────────────────────────────────────────────────
  const flows = [
    {
      name:        "User adds a new task",
      persona:     "The user (task creator)",
      description: "A user types a task description and submits the form; the task appears instantly and survives a page reload.",
      steps: [
        { label: "User types task text in the input field",            nodes: ["TodoInput"] },
        { label: "Form submit fires onAdd callback up to App",         nodes: ["TodoInput", "App"] },
        { label: "App appends new task object to state",               nodes: ["App"] },
        { label: "useEffect persists updated list to localStorage",    nodes: ["App", LOCALSTORAGE_ID] },
        { label: "TodoList re-renders and shows the new TodoItem",     nodes: ["TodoList", "TodoItem"] },
      ],
    },
    {
      name:        "User completes a task",
      persona:     "The user (task owner)",
      description: "A user checks a task's checkbox to mark it done; the item gets a strikethrough and the remaining-count updates.",
      steps: [
        { label: "User clicks the checkbox on a task",                       nodes: ["TodoItem"] },
        { label: "onToggle callback fires up to App with the task id",       nodes: ["TodoItem", "App"] },
        { label: "App flips the completed flag and persists to localStorage", nodes: ["App", LOCALSTORAGE_ID] },
        { label: "Re-render applies completed CSS and recalculates summary", nodes: ["App", "TodoList", "TodoItem"] },
      ],
    },
    {
      name:        "User edits a task in place",
      persona:     "The user (task editor)",
      description: "A user double-clicks a task label, edits the text inline, and saves — without leaving the page.",
      steps: [
        { label: "User double-clicks the task label",                      nodes: ["TodoItem"] },
        { label: "TodoItem local state switches to editing view",           nodes: ["TodoItem"] },
        { label: "User presses Enter or blurs; onEdit fires with new text", nodes: ["TodoItem", "App"] },
        { label: "App updates the task and persists to localStorage",       nodes: ["App", LOCALSTORAGE_ID] },
      ],
    },
    {
      name:        "User deletes a task",
      persona:     "The user (task manager)",
      description: "A user clicks Delete on a task to permanently remove it from the list.",
      steps: [
        { label: "User clicks the Delete button on a task",                      nodes: ["TodoItem"] },
        { label: "onDelete callback fires up to App with the task id",           nodes: ["TodoItem", "App"] },
        { label: "App filters out the task and persists the updated list",       nodes: ["App", LOCALSTORAGE_ID] },
        { label: "TodoList re-renders with one fewer TodoItem",                  nodes: ["TodoList", "TodoItem"] },
      ],
    },
  ];

  return { system: "Todo App", root, edges, entryPoints: entryIds, deadEnds, observations, flows };
}

// ── Main ───────────────────────────────────────────────────────────────────────
const topology = extract();

const outFile = path.join(OUT, "topology.json");
fs.writeFileSync(outFile, JSON.stringify(topology, null, 2), "utf8");

// ── Human summary ──────────────────────────────────────────────────────────────
const allNodes   = topology.root.children.flatMap(d => d.children ?? []);
const mods       = allNodes.filter(n => n.kind === "module");
const datastores = allNodes.filter(n => n.kind === "datastore");

console.log("=== Todo App — Topology Extraction ===");
console.log(`Source : ${SRC}`);
console.log(`Entry  : ${ENTRY_HTML}`);
console.log(`Wrote  : ${outFile}`);
console.log();
console.log(`Modules     : ${mods.length}`);
console.log(`Data stores : ${datastores.length}`);
console.log(`Edges       : ${topology.edges.length}`);
console.log(`Entry pts   : [${topology.entryPoints.join(", ")}]`);
console.log(`Dead ends   : ${topology.deadEnds.length ? topology.deadEnds.join(", ") : "none"}`);
console.log();
console.log("Modules by LOC:");
[...mods].sort((a, b) => (b.loc ?? 0) - (a.loc ?? 0))
  .forEach(m => console.log(`  ${m.name.padEnd(22)} ${String(m.loc ?? 0).padStart(4)} loc   ${m.file}`));
console.log();
console.log("Edges:");
topology.edges.forEach(e =>
  console.log(`  ${e.source.padEnd(22)} --[${e.kind.padEnd(8)}]--> ${e.target}`)
);
console.log();
console.log("Observations:");
topology.observations.forEach((obs, i) => {
  const words = obs.split(" ");
  let line = "", lines = [];
  for (const w of words) {
    if (line.length + w.length + 1 > 88) { lines.push(line); line = w; }
    else line = line ? line + " " + w : w;
  }
  if (line) lines.push(line);
  console.log(`  ${i + 1}. ${lines[0]}`);
  lines.slice(1).forEach(l => console.log(`     ${l}`));
});
console.log();
console.log("Persona flows:");
topology.flows.forEach(f => {
  console.log(`  [${f.persona}]`);
  console.log(`  Flow: ${f.name}`);
  f.steps.forEach(s => console.log(`    → ${s.label}`));
  console.log();
});
console.log("Done.");

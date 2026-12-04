// node scripts/check-hexagon.js  — fails if any file reaches across the hexagon in a forbidden direction.
//
//   core/domain        pure rules            -> may not see ports, application, adapters, I/O or the UI
//   core/ports         contracts only        -> may not see application, adapters, I/O or the UI
//   core/application   use cases             -> may use domain + injected ports; never adapters, Firebase, DOM, UI
//   adapters/driven    outbound adapters     -> implement ports; never the application, domain or UI
//   adapters/driving   web UI (inbound)      -> talk only to BA.services; never adapters, ports, domain, Firebase
//   bootstrap          composition root      -> free to wire both sides
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "client", "Clients-server");

const IO = [/\bdocument\./, /\blocalStorage\b/, /\bsessionStorage\b/, /\bfetch\(/, /\bXMLHttpRequest\b/, /\bfirebase\b/, /\bBA\.core\b/, /\bBA\.data\b/];
const UI = [/\btoast\(/, /openModal\(/, /confirmDialog\(/, /\bwindow\.location/];
const rules = [
  { prefix: "core/domain/",      forbid: [...IO, ...UI, /\bBA\.(adapters|app|ports|services|compose)\b/] },
  { prefix: "core/ports/",       forbid: [...IO, ...UI, /\bBA\.(adapters|app|services|compose)\b/] },
  { prefix: "core/application/", forbid: [...IO, ...UI, /\bBA\.(adapters|ports|services|compose)\b/] },
  { prefix: "adapters/driven/",  forbid: [...UI, /\bdocument\./, /\bBA\.(app|ports|domain|services|compose)\b/] },
  { prefix: "adapters/driving/", forbid: [/\bBA\.(adapters|app|ports|domain|compose|core|data)\b/, /\bfirebase\./, /\bdb\.collection/,
                                          /\bauth\.(signIn|createUser|onAuth)/, /\bFieldValue\b/],
                                 htmlExtra: [/\bdb\./, /\b(snapList|notifyUser|logAudit)\(/] }
];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? (e.name === "node_modules" ? [] : walk(p)) : [p];
  });
}

let bad = 0, scanned = 0;
for (const file of walk(root).filter((f) => /\.(js|html)$/.test(f))) {
  const rel = path.relative(root, file).split(path.sep).join("/");
  const rule = rules.find((r) => rel.startsWith(r.prefix));
  if (!rule) continue;
  const forbid = [...rule.forbid, ...(rel.endsWith(".html") && rule.htmlExtra ? rule.htmlExtra : [])];
  // blank out block comments (keeping line numbers) so comments can't trigger false alarms
  const src = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  scanned++;
  src.split("\n").forEach((line, i) => {
    if (/^\s*\/\//.test(line) || /<script\s+src=/.test(line)) return;
    forbid.forEach((re) => { if (re.test(line)) { console.log(`${rel}:${i + 1}  forbidden ${re}  →  ${line.trim()}`); bad++; } });
  });
}
console.log(bad ? `\n${bad} hexagon violation(s) in ${scanned} files.` : `Hexagon OK (${scanned} files checked).`);
process.exit(bad ? 1 : 0);

// node scripts/migrate-to-hexagonal.js
// Moves the UI (Presentation/) to adapters/driving/web/, points every page at the new loader,
// and removes the old Data/ and Business/ folders. Safe to run once; commit first so you can undo.
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..", "client", "Clients-server");
const from = path.join(root, "Presentation"), to = path.join(root, "adapters", "driving", "web");

if (!fs.existsSync(path.join(root, "core", "application"))) { console.error("core/ is missing. Copy the new folders in first."); process.exit(1); }
if (fs.existsSync(from)) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.cpSync(from, to, { recursive: true });
  fs.rmSync(from, { recursive: true, force: true });
  console.log("moved Presentation/ -> adapters/driving/web/");
}

const pages = path.join(to, "pages");
for (const f of fs.readdirSync(pages).filter((x) => x.endsWith(".html"))) {
  const p = path.join(pages, f);
  const html = fs.readFileSync(p, "utf8");
  const next = html.replace(/(?:[ \t]*<script src="\.\.\/\.\.\/(?:Data|Business)\/[^"]*"><\/script>\r?\n?)+/,
    '  <script src="../../../../bootstrap/loadHexagon.js"></script>\n');
  if (next !== html) { fs.writeFileSync(p, next); console.log("patched", f); } else console.log("unchanged", f);
}

const portal = path.join(to, "js", "portal.js");
if (fs.existsSync(portal)) {
  const js = fs.readFileSync(portal, "utf8")
    .replace(/Load order in every page:[\s\S]*?then this file\./,
      "Load order in every page:\n     Firebase CDN scripts, then bootstrap/loadHexagon.js (builds BA.services), then this file.")
    .replace("talks ONLY to BA.services (business layer)", "talks ONLY to BA.services (the core's inbound ports)");
  fs.writeFileSync(portal, js);
}

for (const old of ["Data", "Business"]) {
  fs.rmSync(path.join(root, old), { recursive: true, force: true });
  console.log("removed", old + "/");
}
console.log("\nDone. Next: npm run check && npm run test:core && npm start");

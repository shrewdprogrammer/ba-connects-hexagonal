// node scripts/smoke-core.js — runs the application core with IN-MEMORY adapters:
// no Firebase, no browser, no DOM. Proves the core is independent of its adapters.
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, "..", "client", "Clients-server");
global.window = globalThis;
[ "core/domain/constants.js", "core/domain/shared.js", "core/domain/profile.js", "core/domain/request.js", "core/domain/audit.js",
  "core/ports/out/outboundPorts.js", "core/ports/in/inboundPorts.js",
  "core/application/platformService.js", "core/application/authService.js",
  "core/application/requestService.js", "core/application/userService.js",
  "adapters/driven/memory/inMemoryPorts.js", "bootstrap/compose.js"
].forEach((f) => vm.runInThisContext(fs.readFileSync(path.join(root, f), "utf8"), { filename: f }));

(async () => {
  const ports = BA.adapters.createInMemoryPorts();
  const S = BA.compose(ports);               // also verifies every port contract
  console.log("✓ contracts: all outbound adapters + inbound services match their ports");

  // register -> login
  assert.equal(await S.auth.register("Ann Client", "ann@x.com", "password1", "client"), "client");
  const pro = await S.auth.register("Bob Pro", "bob@x.com", "password1", "professional");
  assert.equal(pro, "professional");
  assert.equal(await S.auth.login("ann@x.com", "password1"), "client");
  await assert.rejects(S.auth.login("ann@x.com", "wrong"));
  console.log("✓ auth: register / login / bad password");

  const users = await new Promise((res) => ports.users.watchAll(res));
  const ann = users.find((u) => u.fullName === "Ann Client"), bob = users.find((u) => u.fullName === "Bob Pro");
  assert.equal(S.profiles.verifStatus(bob), "pending");
  await S.admin.approveExpert(bob);
  assert.ok(S.profiles.isListed(await ports.users.get(bob.id)));
  console.log("✓ admin: expert approved and listed");

  // request lifecycle
  const id = await S.requests.create({ client: ann, clientUid: ann.id, expert: bob, title: "Sales dashboard", service: "Dashboard Development", message: "Please build a dashboard for me" });
  let r = await ports.requests.get(id);
  assert.equal(r.status, "pending");
  await S.requests.accept(r, bob);
  for (let i = 0; i < 3; i++) await S.requests.advance(await S.dissolve.load(id), bob);
  r = await ports.requests.get(id);
  assert.equal(r.status, "completed"); assert.equal(S.requests.stageOf(r), 3);
  console.log("✓ requests: create -> accept -> 3 milestones -> completed");

  // dissolve by agreement
  const id2 = await S.requests.create({ client: ann, clientUid: ann.id, expert: bob, title: "Second job", service: "Data Cleaning", message: "Clean up my spreadsheets" });
  await S.requests.accept(await ports.requests.get(id2), bob);
  const annP = { ...ann, id: ann.id }, bobP = { ...bob, id: bob.id };
  await S.dissolve.request(await ports.requests.get(id2), annP, "Scope changed");
  assert.equal(S.dissolve.awaitingMe([await ports.requests.get(id2)], bobP).length, 1);
  await S.dissolve.approve(await ports.requests.get(id2), bobP);
  r = await ports.requests.get(id2);
  assert.equal(r.status, "cancelled"); assert.equal(S.dissolve.cancelledBy(r), "mutual");
  console.log("✓ dissolve: request -> awaiting other side -> approved -> cancelled");

  // chat + notifications + audit
  await S.chat.send({ id, professionalId: bob.id, clientId: ann.id, title: "Sales dashboard" }, annP, ann.id, "Hello!", null);
  assert.equal((await S.chat.list(id)).length, 4);              // 3 system milestones + 1 message
  const notes = await new Promise((res) => S.notifications.watchMine(bob.id, res));
  assert.ok(notes.some((n) => n.type === "message"));
  const logs = await new Promise((res) => S.audit.watchAll(res));
  assert.ok(logs.length >= 5);
  console.log("✓ chat, notifications and audit log");

  // domain rules (pure)
  assert.ok(!S.profiles.validateProfessional({ fullName: "A", phone: "1", headline: "", bio: "", skills: "", experience: "", hourlyRate: "", certifications: "" }, []).ok);
  assert.equal(S.chat.checkFile({ size: 11 * 1048576, name: "a.pdf", type: "application/pdf" }).limitMb, 10);
  console.log("✓ domain rules");
  console.log("\nCore runs without Firebase or a DOM. All good.");
})().catch((e) => { console.error("✗", e); process.exit(1); });

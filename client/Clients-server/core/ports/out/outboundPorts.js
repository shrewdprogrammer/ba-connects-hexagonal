/* PORTS (driven / outbound) — what the application core NEEDS from the outside world.
   Each key is a port name; each list is the methods an adapter must provide.
   Adapters live in adapters/driven/*; the composition root verifies they match. */
(function (BA) {
  const out = {
    auth:          ["ready", "signIn", "signUp", "signOut", "deleteCurrentUser", "onChange"],
    users:         ["get", "create", "update", "watch", "watchAll", "watchProfessionals"],
    requests:      ["get", "add", "update", "updateWithMessage", "watchForClient", "watchForProfessional", "watchAll"],
    messages:      ["watch", "list", "add"],
    disputes:      ["add", "watchRaisedBy", "watchAll", "resolve"],
    flags:         ["add", "update", "watchAll", "suspendSenderAndResolve"],
    notifications: ["add", "setByKey", "markRead", "markManyRead", "watchFor"],
    announcements: ["add", "delete", "watchAll"],
    audit:         ["add", "watchAll"],
    settings:      ["watchServices", "saveServices"],
    attachments:   ["cloudinaryEnabled", "storageUpload", "cloudinaryUpload", "inline"],
    markers:       ["stamp", "remove"]   // "server time" value and "delete this field" value
  };

  function assertImplements(kind, name, impl, members) {
    const missing = members.filter((m) => !(impl && m in impl));
    if (missing.length) throw new Error(`${kind} "${name}" is missing: ${missing.join(", ")}`);
  }

  BA.ports = { out, assertImplements };
})(window.BA = window.BA || {});

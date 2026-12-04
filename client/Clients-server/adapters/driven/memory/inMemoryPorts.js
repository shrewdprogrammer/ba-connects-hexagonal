/* DRIVEN ADAPTER (in-memory) — implements EVERY outbound port with plain JS objects.
   Use it for tests, demos, or running the core with no Firebase and no browser. */
(function (BA) {
  BA.adapters = BA.adapters || {};

  BA.adapters.createInMemoryPorts = function () {
    const REMOVE = Symbol("remove");
    let seq = 0, clock = 0;
    const tables = {}, subs = {};
    const table = (n) => (tables[n] = tables[n] || new Map());
    const listeners = (n) => (subs[n] = subs[n] || new Set());
    const rows = (n) => [...table(n)].map(([id, d]) => ({ id, ...d }));
    const emit = (n) => listeners(n).forEach((fn) => fn());
    const put = (n, id, d) => { table(n).set(id, d); emit(n); };
    const add = async (n, d) => { const id = `${n}_${++seq}`; put(n, id, d); return id; };
    const watchRows = (n, pick, cb) => {
      const run = () => cb(rows(n).filter(pick));
      listeners(n).add(run); run();
      return () => listeners(n).delete(run);
    };
    const merge = (obj, patch) => {
      const out = structuredClone(obj || {});
      for (const [k, v] of Object.entries(patch)) {
        const path = k.split("."); let t = out;
        for (let i = 0; i < path.length - 1; i++) t = t[path[i]] = t[path[i]] || {};
        const last = path[path.length - 1];
        if (v === REMOVE) delete t[last]; else t[last] = v;
      }
      return out;
    };
    const patch = (n, id, p) => { if (!table(n).has(id)) throw new Error(`${n}/${id} not found`); put(n, id, merge(table(n).get(id), p)); };
    const msgTable = (reqId) => `messages:${reqId}`;
    const byTime = (a, b) => (a.createdAt || 0) - (b.createdAt || 0);

    /* auth */
    const accounts = new Map(); let signedIn = null; const authSubs = new Set();
    const setUser = (u) => { signedIn = u; authSubs.forEach((cb) => cb(u)); };

    return {
      markers: { stamp: () => ++clock, remove: () => REMOVE },
      auth: {
        ready: () => Promise.resolve(),
        signUp: async (email, pw) => {
          if (accounts.has(email)) throw Object.assign(new Error("exists"), { code: "auth/email-already-in-use" });
          const u = { uid: `uid_${++seq}`, email }; accounts.set(email, { ...u, pw }); setUser(u); return u;
        },
        signIn: async (email, pw) => {
          const a = accounts.get(email);
          if (!a || a.pw !== pw) throw Object.assign(new Error("bad credentials"), { code: "auth/invalid-credential" });
          const u = { uid: a.uid, email }; setUser(u); return u;
        },
        signOut: async () => setUser(null),
        deleteCurrentUser: async (u) => { accounts.delete(u.email); setUser(null); },
        onChange: (cb) => { authSubs.add(cb); Promise.resolve().then(() => cb(signedIn)); return () => authSubs.delete(cb); }
      },
      users: {
        get: async (uid) => (table("users").has(uid) ? { id: uid, ...table("users").get(uid) } : null),
        create: async (uid, data) => put("users", uid, data),
        update: async (uid, p) => patch("users", uid, p),
        watch: (uid, cb) => watchRows("users", (u) => u.id === uid, (l) => cb(l[0] || null)),
        watchAll: (cb) => watchRows("users", () => true, cb),
        watchProfessionals: (cb) => watchRows("users", (u) => u.role === "professional", cb)
      },
      requests: {
        get: async (id) => (table("requests").has(id) ? { id, ...table("requests").get(id) } : null),
        add: (d) => add("requests", d),
        update: async (id, p) => patch("requests", id, p),
        updateWithMessage: async (id, p, m) => { patch("requests", id, p); await add(msgTable(id), m); },
        watchForClient: (uid, cb) => watchRows("requests", (r) => r.clientId === uid, cb),
        watchForProfessional: (uid, cb) => watchRows("requests", (r) => r.professionalId === uid, cb),
        watchAll: (cb) => watchRows("requests", () => true, cb)
      },
      messages: {
        watch: (reqId, cb) => watchRows(msgTable(reqId), () => true, (l) => cb(l.sort(byTime))),
        list: async (reqId) => rows(msgTable(reqId)).sort(byTime),
        add: (reqId, d) => add(msgTable(reqId), d)
      },
      disputes: {
        add: (d) => add("disputes", d),
        watchRaisedBy: (uid, cb) => watchRows("disputes", (d) => d.raisedBy === uid, cb),
        watchAll: (cb) => watchRows("disputes", () => true, cb),
        resolve: async ({ id, patch: p, request = null, message = null }) => {
          patch("disputes", id, p);
          if (request) patch("requests", request.id, request.patch);
          if (request && message) await add(msgTable(request.id), message);
        }
      },
      flags: {
        add: (d) => add("flags", d),
        update: async (id, p) => patch("flags", id, p),
        watchAll: (cb) => watchRows("flags", () => true, cb),
        suspendSenderAndResolve: async (userId, flagId, fp) => { patch("users", userId, { status: "suspended" }); patch("flags", flagId, fp); }
      },
      notifications: {
        add: (d) => add("notifications", d),
        setByKey: async (key, d) => put("notifications", key, d),
        markRead: async (id) => patch("notifications", id, { read: true }),
        markManyRead: async (ids) => ids.forEach((id) => patch("notifications", id, { read: true })),
        watchFor: (uid, cb) => watchRows("notifications", (n) => n.userId === uid, cb)
      },
      announcements: {
        add: (d) => add("announcements", d),
        delete: async (id) => { table("announcements").delete(id); emit("announcements"); },
        watchAll: (cb) => watchRows("announcements", () => true, cb)
      },
      audit: {
        add: (d) => add("auditLogs", d),
        watchAll: (cb) => watchRows("auditLogs", () => true, cb)
      },
      settings: {
        watchServices: (cb) => watchRows("settings", (s) => s.id === "services", (l) => cb(l[0] ? l[0].list : null)),
        saveServices: async (list) => put("settings", "services", { list })
      },
      attachments: {
        cloudinaryEnabled: () => false,
        storageUpload: () => Promise.reject({ code: "storage/unavailable" }),
        cloudinaryUpload: () => Promise.reject(new Error("not configured")),
        inline: async (f) => ({ name: f.name, size: f.size, url: "data:,", inline: true })
      }
    };
  };
})(window.BA = window.BA || {});

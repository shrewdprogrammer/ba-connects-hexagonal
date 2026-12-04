/* DRIVEN ADAPTER (Firestore) — implements port: audit. */
(function (BA) {
  BA.adapters.createFirestoreAuditRepository = ({ db, snapList }) => ({
    audit: {
      add: (data) => db.collection("auditLogs").add(data),
      watchAll: (cb, err) => db.collection("auditLogs").onSnapshot((s) => cb(snapList(s)), err)
    }
  });
})(window.BA = window.BA || {});

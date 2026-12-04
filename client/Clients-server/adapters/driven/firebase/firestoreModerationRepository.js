/* DRIVEN ADAPTER (Firestore) — implements ports: disputes, flags. */
(function (BA) {
  BA.adapters.createFirestoreModerationRepository = ({ db, snapList }) => {
    const col = (n) => db.collection(n);
    return {
      disputes: {
        add: (data) => col("disputes").add(data),
        watchRaisedBy: (uid, cb, err) => col("disputes").where("raisedBy", "==", uid).onSnapshot((s) => cb(snapList(s)), err),
        watchAll: (cb, err) => col("disputes").onSnapshot((s) => cb(snapList(s)), err),
        /** Atomic: update dispute, optionally patch the request, optionally post a chat message. */
        resolve({ id, patch, request = null, message = null }) {
          const batch = db.batch();
          batch.update(col("disputes").doc(id), patch);
          if (request) batch.update(col("requests").doc(request.id), request.patch);
          if (request && message) batch.set(col("requests").doc(request.id).collection("messages").doc(), message);
          return batch.commit();
        }
      },
      flags: {
        add: (data) => col("flags").add(data),
        update: (id, patch) => col("flags").doc(id).update(patch),
        watchAll: (cb, err) => col("flags").onSnapshot((s) => cb(snapList(s)), err),
        suspendSenderAndResolve(userId, flagId, flagPatch) {
          const batch = db.batch();
          batch.update(col("users").doc(userId), { status: "suspended" });
          batch.update(col("flags").doc(flagId), flagPatch);
          return batch.commit();
        }
      }
    };
  };
})(window.BA = window.BA || {});

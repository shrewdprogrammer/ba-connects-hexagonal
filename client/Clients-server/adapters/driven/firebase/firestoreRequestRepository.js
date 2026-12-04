/* DRIVEN ADAPTER (Firestore) — implements ports: requests, messages (chat sub-collection). */
(function (BA) {
  BA.adapters.createFirestoreRequestRepository = ({ db, snapList, one }) => {
    const col = (n) => db.collection(n);
    return {
      requests: {
        get: async (id) => one(await col("requests").doc(id).get()),
        add: async (data) => (await col("requests").add(data)).id,
        update: (id, patch) => col("requests").doc(id).update(patch),
        /** Atomic: patch the request AND post a chat message. */
        updateWithMessage(id, patch, message) {
          const ref = col("requests").doc(id), batch = db.batch();
          batch.update(ref, patch);
          batch.set(ref.collection("messages").doc(), message);
          return batch.commit();
        },
        watchForClient: (uid, cb, err) => col("requests").where("clientId", "==", uid).onSnapshot((s) => cb(snapList(s)), err),
        watchForProfessional: (uid, cb, err) => col("requests").where("professionalId", "==", uid).onSnapshot((s) => cb(snapList(s)), err),
        watchAll: (cb, err) => col("requests").onSnapshot((s) => cb(snapList(s)), err)
      },
      messages: {
        watch: (reqId, cb, err) =>
          col("requests").doc(reqId).collection("messages").orderBy("createdAt").onSnapshot((s) => cb(snapList(s)), err),
        list: async (reqId) => snapList(await col("requests").doc(reqId).collection("messages").orderBy("createdAt").get()),
        add: (reqId, data) => col("requests").doc(reqId).collection("messages").add(data)
      }
    };
  };
})(window.BA = window.BA || {});

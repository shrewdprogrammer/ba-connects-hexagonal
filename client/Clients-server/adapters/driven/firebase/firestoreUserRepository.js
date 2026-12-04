/* DRIVEN ADAPTER (Firestore) — implements port: users. */
(function (BA) {
  BA.adapters.createFirestoreUserRepository = ({ db, snapList, one }) => {
    const col = (n) => db.collection(n);
    return {
      users: {
        get: async (uid) => one(await col("users").doc(uid).get()),
        create: (uid, data) => col("users").doc(uid).set(data),
        update: (uid, patch) => col("users").doc(uid).update(patch),
        watch: (uid, cb, err) => col("users").doc(uid).onSnapshot((s) => cb(one(s)), err),
        watchAll: (cb, err) => col("users").onSnapshot((s) => cb(snapList(s)), err),
        watchProfessionals: (cb, err) =>
          col("users").where("role", "==", "professional").onSnapshot((s) => cb(snapList(s)), err)
      }
    };
  };
})(window.BA = window.BA || {});

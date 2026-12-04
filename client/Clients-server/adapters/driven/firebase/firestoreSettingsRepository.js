/* DRIVEN ADAPTER (Firestore) — implements port: settings. */
(function (BA) {
  BA.adapters.createFirestoreSettingsRepository = ({ db, FieldValue }) => {
    const doc = () => db.collection("settings").doc("services");
    return {
      settings: {
        watchServices: (cb, err) => doc().onSnapshot((s) => cb(s.exists ? s.data().list : null), err),
        saveServices: (list) => doc().set({ list, updatedAt: FieldValue.serverTimestamp() })
      }
    };
  };
})(window.BA = window.BA || {});

/* DRIVEN ADAPTER (Firebase) — the ONLY file that initialises Firebase. Other adapters receive this client. */
(function (BA) {
  const config = {
    apiKey: "AIzaSyCuzpw8gDmGazGRmPJFVw1mYbf-1TJnt9w",
    authDomain: "pnr-connect.firebaseapp.com",
    projectId: "pnr-connect",
    storageBucket: "pnr-connect.firebasestorage.app",
    messagingSenderId: "393668308108",
    appId: "1:393668308108:web:3cfca8254a58731aebdfa9",
    measurementId: "G-ZE1S40PVSZ"
  };
  if (!firebase.apps.length) firebase.initializeApp(config);

  const auth = firebase.auth();
  // Session-only sign-in; every sign-in call awaits `ready` first.
  const ready = auth.setPersistence(firebase.auth.Auth.Persistence.SESSION)
    .catch((err) => console.warn("Could not set session persistence:", err));
  const db = firebase.firestore();
  db.settings({ experimentalAutoDetectLongPolling: true });

  const snapList = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }));
  const one = (snap) => (snap.exists ? { id: snap.id, ...snap.data() } : null);

  BA.adapters = BA.adapters || {};
  BA.adapters.firebaseClient = { auth, db, ready, FieldValue: firebase.firestore.FieldValue, snapList, one };
})(window.BA = window.BA || {});

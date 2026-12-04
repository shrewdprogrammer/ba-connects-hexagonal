/* DRIVEN ADAPTER (Firebase) — implements port: auth. */
(function (BA) {
  BA.adapters.createFirebaseAuthGateway = ({ auth, ready }) => ({
    auth: {
      ready: () => ready,
      signIn: (email, pw) => auth.signInWithEmailAndPassword(email, pw).then((c) => c.user),
      signUp: (email, pw) => auth.createUserWithEmailAndPassword(email, pw).then((c) => c.user),
      signOut: () => auth.signOut(),
      deleteCurrentUser: (user) => user.delete(),
      onChange: (cb) => auth.onAuthStateChanged(cb)
    }
  });
})(window.BA = window.BA || {});

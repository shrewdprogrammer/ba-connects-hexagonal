/* DRIVEN ADAPTER (Firebase) — implements port: markers. */
(function (BA) {
  BA.adapters.createFirestoreMarkers = ({ FieldValue }) => ({
    markers: {
      stamp: () => FieldValue.serverTimestamp(),   // server time marker
      remove: () => FieldValue.delete()            // "delete this field" marker
    }
  });
})(window.BA = window.BA || {});

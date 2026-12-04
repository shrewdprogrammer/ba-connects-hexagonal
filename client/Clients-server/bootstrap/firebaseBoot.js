/* COMPOSITION ROOT (browser) — plugs the Firebase adapters into the core and publishes BA.services. */
(function (BA) {
  const A = BA.adapters, fb = A.firebaseClient;
  const ports = Object.assign({},
    A.createFirebaseAuthGateway(fb),
    A.createFirestoreMarkers(fb),
    A.createFirestoreUserRepository(fb),
    A.createFirestoreRequestRepository(fb),
    A.createFirestoreModerationRepository(fb),
    A.createFirestoreNotificationRepository(fb),
    A.createFirestoreAuditRepository(fb),
    A.createFirestoreSettingsRepository(fb),
    A.createAttachmentStorage()
  );
  BA.services = BA.compose(ports);
})(window.BA = window.BA || {});

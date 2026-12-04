/* Loads the whole hexagon in dependency order, so each page needs just ONE tag:
     <script src="../../../../bootstrap/loadHexagon.js"></script>
   (put it after the Firebase CDN scripts, before js/portal.js or js/script.js).
   Order: domain -> ports -> application -> driven adapters -> composition. */
(function () {
  const base = document.currentScript.src.replace(/bootstrap\/loadHexagon\.js.*$/, "");
  const files = [
    "core/domain/constants.js", "core/domain/shared.js", "core/domain/profile.js",
    "core/domain/request.js", "core/domain/audit.js",
    "core/ports/out/outboundPorts.js", "core/ports/in/inboundPorts.js",
    "core/application/platformService.js", "core/application/authService.js",
    "core/application/requestService.js", "core/application/userService.js",
    "adapters/driven/firebase/firebaseClient.js", "adapters/driven/firebase/firestoreMarkers.js",
    "adapters/driven/firebase/firebaseAuthGateway.js", "adapters/driven/firebase/firestoreUserRepository.js",
    "adapters/driven/firebase/firestoreRequestRepository.js", "adapters/driven/firebase/firestoreModerationRepository.js",
    "adapters/driven/firebase/firestoreNotificationRepository.js", "adapters/driven/firebase/firestoreAuditRepository.js",
    "adapters/driven/firebase/firestoreSettingsRepository.js", "adapters/driven/firebase/attachmentStorage.js",
    "bootstrap/compose.js", "bootstrap/firebaseBoot.js"
  ];
  files.forEach((f) => document.write('<script src="' + base + f + '"><\/script>'));
})();

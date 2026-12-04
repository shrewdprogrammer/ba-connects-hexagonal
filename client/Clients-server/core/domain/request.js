/* DOMAIN — request lifecycle, dissolve-by-agreement rules, chat upload rules. Pure. */
(function (BA) {
  /* ---- lifecycle: pending -> accepted (stage 0..2) -> completed (3) | declined | withdrawn ---- */
  const STEP_RULES = [
    { field: "startedAt",   note: "Work started" },
    { field: "deliveredAt", note: "Work delivered · awaiting client review" },
    { field: "completedAt", note: "Project completed" }
  ];
  const stageOf = (r) => (r.status === "completed" ? 3 : Number(r.stage) || 0);
  const pending = (list) => list.filter((r) => r.status === "pending");

  /* ---- dissolve by mutual agreement ---- */
  const DISSOLVE_TAB = { client: "workspace", professional: "projects" };
  const party = (req, profile, fallbackUid) => {
    const isClient = profile.role === "client";
    return {
      uid: profile.id || fallbackUid,
      otherId: isClient ? req.professionalId : req.clientId,
      otherName: (isClient ? req.professionalName : req.clientName) || "the other party",
      otherRole: isClient ? "professional" : "client"
    };
  };
  const cancelledBy = (req) => (req.dissolve && req.dissolve.status === "admin_decided" ? "admin" : "mutual");
  /** Requests where the OTHER side is waiting on me. */
  const awaitingMe = (list, profile, fallbackUid) => {
    const uid = profile.id || fallbackUid;
    return list.filter((r) => r.status === "accepted" && r.dissolve && r.dissolve.status === "pending" && !r.dissolve.reported && r.dissolve.byId !== uid);
  };
  /** Returns a message when the action isn't allowed, otherwise null. */
  const guardDissolve = (act, req) => {
    if (req.status !== "accepted") return "This project is no longer active.";
    if (!["request", "report"].includes(act) && req.dissolve && req.dissolve.reported) return "This is already with an admin.";
    return null;
  };

  /* ---- chat attachment rules ---- */
  const MAX_UPLOAD = 10 * 1024 * 1024, MAX_VIDEO_UPLOAD = 100 * 1024 * 1024, MAX_INLINE = 600 * 1024;
  const isVideo = (f) => (f.type || "").startsWith("video/") || /\.(mp4|mov|avi|mkv|webm|m4v)$/i.test(f.name || "");
  const limitFor = (f) => (isVideo(f) ? MAX_VIDEO_UPLOAD : MAX_UPLOAD);
  /** null if OK, else { mb, limitMb, video }. */
  const checkFile = (f) => {
    if (f.size <= limitFor(f)) return null;
    return { mb: (f.size / 1048576).toFixed(1), limitMb: Math.round(limitFor(f) / 1048576), video: isVideo(f) };
  };

  BA.domain.request = {
    STEP_RULES, stageOf, pending,
    DISSOLVE_TAB, party, cancelledBy, awaitingMe, guardDissolve,
    upload: { MAX_UPLOAD, MAX_VIDEO_UPLOAD, MAX_INLINE, isVideo, limitFor, checkFile }
  };
})(window.BA = window.BA || {});

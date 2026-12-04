/* PORTS (driving / inbound) — what the application core OFFERS.
   The web UI (adapters/driving/web) may only call these, through BA.services. */
(function (BA) {
  BA.ports.in = {
    values:        ["DEFAULT_SERVICES", "SERVICES", "STAGES", "PLATFORM_FEE_RATE", "DASHBOARDS", "millis", "byNewest", "listFrom", "completion"],
    session:       ["get", "set", "setProfile", "uid"],
    auth:          ["register", "login", "logout", "resolveVisitor", "onceVisitorRole", "guard", "watchProfile"],
    requests:      ["stageOf", "pending", "watchForClient", "watchForProfessional", "watchAll", "create", "accept", "decline", "withdraw", "advance"],
    dissolve:      ["TAB", "party", "cancelledBy", "awaitingMe", "request", "withdraw", "decline", "approve", "guard", "load"],
    disputes:      ["watchMine", "watchAll", "reportable", "open", "resolve", "dissolveProject", "canDissolve"],
    flags:         ["watchAll", "report", "setStatus", "suspendSender"],
    chat:          ["isVideo", "limitFor", "checkFile", "watch", "list", "upload", "send"],
    profiles:      ["verifStatus", "isListed", "watchProfessionals", "clientFields", "professionalFields", "completion",
                    "validateClient", "validateProfessional", "saveClient", "saveProfessional", "setAvailability", "searchExperts"],
    admin:         ["watchUsers", "experts", "pendingExperts", "filterUsers", "filterRequests", "demandBreakdown",
                    "toggleSuspend", "approveExpert", "rejectExpert", "announce", "deleteAnnouncement"],
    audit:         ["log", "watchAll", "filter", "toCsv"],
    notifications: ["notify", "watchMine", "markRead", "markAllRead"],
    announcements: ["watchAll", "visibleTo"],
    catalog:       ["watch", "add", "remove"]
  };
})(window.BA = window.BA || {});

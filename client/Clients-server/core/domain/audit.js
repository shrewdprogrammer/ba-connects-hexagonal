/* DOMAIN — audit-log and announcement rules. Pure. */
(function (BA) {
  const filterLogs = (logs, { q = "", type = "all" } = {}) => {
    q = q.trim().toLowerCase();
    return logs.filter((l) => (type === "all" || l.type === type) &&
      (!q || `${l.text} ${l.actorName} ${l.type}`.toLowerCase().includes(q)));
  };
  /** CSV text for an export. `fmt` formats timestamps. */
  const toCsv = (list, fmt) => {
    const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [["Date", "Type", "Actor", "Role", "Event"],
      ...list.map((l) => [fmt(l.createdAt), l.type, l.actorName, l.actorRole, l.text])];
    return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  };
  const visibleAnnouncements = (list, role) => list.filter((a) => a.target === "all" || a.target === role);

  BA.domain.audit = { filterLogs, toCsv, visibleAnnouncements };
})(window.BA = window.BA || {});

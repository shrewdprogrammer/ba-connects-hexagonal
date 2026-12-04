/* DOMAIN — tiny pure helpers shared by the rules. */
(function (BA) {
  const millis = (ts) => { const d = ts && ts.toDate ? ts.toDate() : ts ? new Date(ts) : null; return d ? d.getTime() : Date.now(); };
  const byNewest = (a, b) => millis(b.createdAt) - millis(a.createdAt);
  const listFrom = (v) => Array.isArray(v) ? v : String(v || "").split(",").map((s) => s.trim()).filter(Boolean);
  const completion = (fields) => {
    const missing = fields.filter(([, ok]) => !ok).map(([label]) => label);
    return { pct: Math.round(((fields.length - missing.length) / fields.length) * 100), missing };
  };

  BA.domain = BA.domain || {};
  BA.domain.shared = { millis, byNewest, listFrom, completion };
})(window.BA = window.BA || {});

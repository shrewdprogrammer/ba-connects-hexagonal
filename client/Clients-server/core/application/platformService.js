/* APPLICATION CORE — session, audit log, notifications, announcements, service catalog.
   Depends only on: BA.domain (rules) and the outbound ports injected by the composition root. */
(function (BA) {
  BA.app = BA.app || {};

  BA.app.platformService = function ({ ports: D, S }) {
    const { DEFAULT_SERVICES, STAGES, PLATFORM_FEE_RATE, DASHBOARDS } = BA.domain.constants;
    const { millis, byNewest, listFrom, completion } = BA.domain.shared;
    const rules = BA.domain.audit;
    const stamp = () => D.markers.stamp();
    const SERVICES = [...DEFAULT_SERVICES];             // live list, mutated by catalog.watch()

    /* ---------- session (who is acting) ---------- */
    let current = { user: null, profile: null };
    const session = {
      get: () => current,
      set: (user, profile) => { current = { user, profile }; },
      setProfile: (profile) => { current.profile = profile; },
      uid: () => current.user && current.user.uid
    };

    /* ---------- audit log (never throws) ---------- */
    const audit = {
      log(type, text) {
        const p = current.profile;
        return D.audit.add({
          type, text,
          actorId: (current.user && current.user.uid) || null,
          actorName: (p && p.fullName) || "System",
          actorRole: (p && p.role) || "system",
          createdAt: stamp()
        }).catch(() => {});
      },
      watchAll: (cb, err) => D.audit.watchAll((l) => cb(l.sort(byNewest)), err),
      filter: rules.filterLogs,
      toCsv: rules.toCsv
    };

    /* ---------- notifications ---------- */
    const notifications = {
      /** `key` makes it a rolling notification (one per thread). Never throws. */
      notify(userId, text, { tab = "", requestId = "", type = "info", key = "" } = {}) {
        if (!userId) return Promise.resolve();
        const data = { userId, text, tab, requestId, type, read: false, createdAt: stamp() };
        return (key ? D.notifications.setByKey(key, data) : D.notifications.add(data))
          .catch((e) => console.warn("notify failed", e));
      },
      watchMine: (uid, cb, err) => D.notifications.watchFor(uid, cb, err),
      markRead: (id) => D.notifications.markRead(id).catch(() => {}),
      markAllRead(notes) {
        const ids = notes.filter((n) => !n.read).map((n) => n.id);
        return ids.length ? D.notifications.markManyRead(ids).catch(() => {}) : Promise.resolve();
      }
    };

    const announcements = {
      watchAll: (cb, err) => D.announcements.watchAll(cb, err),
      visibleTo: rules.visibleAnnouncements
    };

    /* ---------- service catalog ---------- */
    const catalog = {
      watch(onChange) {
        return D.settings.watchServices((list) => {
          const next = Array.isArray(list) && list.length ? list : DEFAULT_SERVICES;
          SERVICES.length = 0; SERVICES.push(...next);
          if (onChange) onChange(SERVICES);
        }, () => { if (onChange) onChange(SERVICES); });
      },
      async add(name) {
        name = String(name || "").trim().replace(/\s+/g, " ");
        if (name.length < 2) throw new Error("Enter a service name.");
        if (SERVICES.some((s) => s.toLowerCase() === name.toLowerCase())) throw new Error("That service already exists.");
        await D.settings.saveServices([...SERVICES, name]);
        audit.log("settings", `Admin added the service “${name}”`);
        return name;
      },
      async remove(name) {
        if (SERVICES.length <= 1) throw new Error("At least one service must remain.");
        await D.settings.saveServices(SERVICES.filter((s) => s !== name));
        audit.log("settings", `Admin removed the service “${name}”`);
      }
    };

    Object.assign(S, { DEFAULT_SERVICES, SERVICES, STAGES, PLATFORM_FEE_RATE, DASHBOARDS,
      session, audit, notifications, announcements, catalog, millis, byNewest, listFrom, completion });
  };
})(window.BA = window.BA || {});

/* APPLICATION CORE — profiles, expert verification, user administration, announcements. */
(function (BA) {
  BA.app = BA.app || {};

  BA.app.userService = function ({ ports: D, S }) {
    const A = S.audit, N = S.notifications;
    const P = BA.domain.profile;
    const stamp = () => D.markers.stamp();

    const profiles = {
      verifStatus: P.verifStatus,
      isListed: P.isListed,
      watchProfessionals: (cb, err) => D.users.watchProfessionals((l) => cb(l.filter(P.isListed)), err),
      clientFields: P.clientFields,
      professionalFields: P.professionalFields,
      completion: (fields) => S.completion(fields),
      validateClient: P.validateClient,
      validateProfessional: P.validateProfessional,
      searchExperts: P.searchExperts,

      async saveClient(uid, v) {
        const type = v.accountType === "company" ? "company" : "personal";
        await D.users.update(uid, { fullName: v.fullName, phone: v.phone, jobRole: v.jobRole, accountType: type,
          companyName: type === "company" ? v.companyName : "", updatedAt: stamp() });
        A.log("profile", `${v.fullName} updated their client profile`);
      },
      async saveProfessional(uid, v, services) {
        await D.users.update(uid, { fullName: v.fullName, phone: v.phone, headline: v.headline, bio: v.bio,
          services, skills: S.listFrom(v.skills), experience: Number(v.experience), hourlyRate: Number(v.hourlyRate),
          certifications: v.certifications, updatedAt: stamp() });
        A.log("profile", `${v.fullName} updated their expert profile`);
      },
      async setAvailability(uid, available) { await D.users.update(uid, { availability: available ? "available" : "busy" }); }
    };

    const admin = {
      watchUsers: (cb, err) => D.users.watchAll((l) => cb(l.sort(S.byNewest)), err),
      experts: (users) => users.filter((u) => u.role === "professional"),
      pendingExperts: (users) => admin.experts(users).filter((u) => P.verifStatus(u) === "pending"),
      filterUsers(users, { q = "", role = "all", status = "all" }) {
        q = q.trim().toLowerCase();
        return users.filter((u) => (role === "all" || u.role === role) &&
          (status === "all" || (u.status === "suspended" ? "suspended" : "active") === status) &&
          (!q || `${u.fullName} ${u.email}`.toLowerCase().includes(q)));
      },
      filterRequests(reqs, { q = "", status = "all", service = "all" }) {
        q = q.trim().toLowerCase();
        return reqs.filter((r) => (status === "all" || r.status === status) && (service === "all" || r.service === service) &&
          (!q || `${r.title} ${r.clientName} ${r.professionalName}`.toLowerCase().includes(q)));
      },
      demandBreakdown(reqs, limit = 8) {
        const counts = {};
        reqs.forEach((r) => { if (r.service) counts[r.service] = (counts[r.service] || 0) + 1; });
        return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, limit);
      },

      async toggleSuspend(user) {
        const suspending = user.status !== "suspended";
        await D.users.update(user.id, { status: suspending ? "suspended" : "active" });
        A.log("user", `Admin ${suspending ? "suspended" : "reactivated"} ${user.fullName} (${user.role})`);
        return suspending;
      },
      async approveExpert(user) {
        await D.users.update(user.id, { verified: true, verificationStatus: "approved", rejectionNote: D.markers.remove(), verifiedAt: stamp() });
        N.notify(user.id, "Your expert profile was approved. You're now listed in the Expert Directory.", { tab: "profile", type: "info" });
        A.log("verification", `Admin approved expert ${user.fullName}`);
      },
      async rejectExpert(user, note) {
        note = String(note || "").trim();
        await D.users.update(user.id, { verified: false, verificationStatus: "rejected", rejectionNote: note });
        N.notify(user.id, `Your expert verification was declined.${note ? " Note: " + note : ""}`, { tab: "profile", type: "info" });
        A.log("verification", `Admin rejected expert ${user.fullName}`);
      },

      async announce(target, message, adminProfile) {
        message = String(message || "").trim();
        if (message.length < 5) throw new Error("Write a longer message.");
        await D.announcements.add({ target, message, authorId: S.session.uid(), authorName: adminProfile.fullName, createdAt: stamp() });
        A.log("announcement", `Admin broadcast an announcement to ${{ all: "Everyone", client: "Clients", professional: "Experts" }[target]}`);
      },
      async deleteAnnouncement(id) { await D.announcements.delete(id); A.log("announcement", "Admin deleted an announcement"); }
    };

    Object.assign(S, { profiles, admin });
  };
})(window.BA = window.BA || {});

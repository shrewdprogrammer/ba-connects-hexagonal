/* DRIVEN ADAPTER (Firestore) — implements ports: notifications, announcements. */
(function (BA) {
  BA.adapters.createFirestoreNotificationRepository = ({ db, snapList }) => {
    const col = (n) => db.collection(n);
    return {
      notifications: {
        add: (data) => col("notifications").add(data),
        setByKey: (key, data) => col("notifications").doc(key).set(data),
        markRead: (id) => col("notifications").doc(id).update({ read: true }),
        markManyRead(ids) {
          const batch = db.batch();
          ids.forEach((id) => batch.update(col("notifications").doc(id), { read: true }));
          return batch.commit();
        },
        watchFor: (uid, cb, err) => col("notifications").where("userId", "==", uid).onSnapshot((s) => cb(snapList(s)), err)
      },
      announcements: {
        add: (data) => col("announcements").add(data),
        delete: (id) => col("announcements").doc(id).delete(),
        watchAll: (cb, err) => col("announcements").onSnapshot((s) => cb(snapList(s)), err)
      }
    };
  };
})(window.BA = window.BA || {});

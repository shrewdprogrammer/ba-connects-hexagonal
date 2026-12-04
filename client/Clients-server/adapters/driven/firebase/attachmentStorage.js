/* DRIVEN ADAPTER (Cloudinary / Firebase Storage / inline base64) — implements port: attachments. */
(function (BA) {
  const CLOUDINARY_CLOUD_NAME = "";    // fill in to enable Cloudinary
  const CLOUDINARY_UPLOAD_PRESET = ""; // must be an UNSIGNED preset

  BA.adapters.createAttachmentStorage = () => ({
    attachments: {
      cloudinaryEnabled: () => !!(CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET),

      storageUpload(requestId, file, onProgress) {
        return new Promise((resolve, reject) => {
          if (!firebase.storage) return reject({ code: "storage/unavailable" });
          let ref, task, moved = false, done = false;
          try {
            const safe = file.name.replace(/[^\w.\-]+/g, "_");
            ref = firebase.storage().ref(`attachments/${requestId}/${Date.now()}_${safe}`);
            task = ref.put(file, { contentType: file.type || "application/octet-stream" });
          } catch (err) { return reject({ code: "storage/unavailable", message: err.message }); }
          const stall = setTimeout(() => { if (!moved && !done) { task.cancel(); reject({ code: "storage/unavailable" }); } }, 12000);
          task.on("state_changed",
            (s) => { if (s.bytesTransferred > 0) moved = true; onProgress && onProgress(Math.round((s.bytesTransferred / s.totalBytes) * 100)); },
            (err) => { done = true; clearTimeout(stall); reject(err); },
            async () => {
              done = true; clearTimeout(stall);
              try { resolve({ name: file.name, size: file.size, url: await ref.getDownloadURL() }); }
              catch (err) { reject(err); }
            });
        });
      },

      cloudinaryUpload(requestId, file, onProgress) {
        return new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest(), form = new FormData();
          form.append("file", file);
          form.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
          form.append("folder", `attachments/${requestId}`);
          xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`);
          xhr.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100)); };
          xhr.timeout = 600000;
          xhr.onload = () => {
            let data = {};
            try { data = JSON.parse(xhr.responseText); } catch (_) {}
            if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) resolve({ name: file.name, size: file.size, url: data.secure_url });
            else reject(new Error((data.error && data.error.message) || `Cloudinary upload failed (${xhr.status}).`));
          };
          xhr.onerror = () => reject(new Error("Couldn't reach Cloudinary. Check your internet connection."));
          xhr.ontimeout = () => reject(new Error("The upload timed out."));
          xhr.send(form);
        });
      },

      inline(file) {
        return new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve({ name: file.name, size: file.size, url: r.result, inline: true });
          r.onerror = () => reject(new Error("Couldn't read that file."));
          r.readAsDataURL(file);
        });
      }
    }
  });
})(window.BA = window.BA || {});

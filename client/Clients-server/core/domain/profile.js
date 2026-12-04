/* DOMAIN — profile rules: completeness, validation, verification, directory search. Pure. */
(function (BA) {
  const { listFrom } = BA.domain.shared;
  const PHONE = /^[+()\d\s-]{7,20}$/;

  const verifStatus = (u) => u.verificationStatus || (u.verified ? "approved" : "pending");
  const isListed = (u) => u.status !== "suspended" && (u.verified === true || u.verificationStatus === "approved");

  const clientFields = (p = {}) => [
    ["Full name", !!p.fullName], ["Phone number", !!p.phone], ["Professional role", !!p.jobRole],
    ["Account type", !!p.accountType], ["Company name", p.accountType !== "company" || !!p.companyName]
  ];
  const professionalFields = (p = {}) => [
    ["Display name", !!p.fullName], ["Contact number", !!p.phone], ["Headline", !!p.headline], ["Bio", !!p.bio],
    ["Services", listFrom(p.services).length > 0], ["Skills & tools", listFrom(p.skills).length > 0],
    ["Experience", p.experience !== undefined && p.experience !== "" && p.experience !== null],
    ["Hourly rate", Number(p.hourlyRate) > 0], ["Certifications", !!p.certifications]
  ];

  function validateClient(v) {
    const errors = {};
    if (v.fullName.length < 2) errors.fullName = "Please enter your full name.";
    if (!PHONE.test(v.phone)) errors.phone = "Enter a valid phone number (7–20 digits).";
    if (v.jobRole.length < 2) errors.jobRole = "Tell us your professional role.";
    if (v.accountType === "company" && v.companyName.length < 2) errors.companyName = "Company name is required for company accounts.";
    return { ok: !Object.keys(errors).length, errors };
  }
  function validateProfessional(v, services) {
    const errors = {};
    if (v.fullName.length < 2) errors.fullName = "Please enter your display name.";
    if (!PHONE.test(v.phone)) errors.phone = "Enter a valid contact number.";
    if (v.headline.length < 5) errors.headline = "Add a short headline (at least 5 characters).";
    if (v.bio.length < 20) errors.bio = "Write a bio of at least 20 characters.";
    if (!services.length) errors.services = "Select at least one service.";
    if (!listFrom(v.skills).length) errors.skills = "List at least one skill or tool.";
    const exp = Number(v.experience);
    if (v.experience === "" || !Number.isFinite(exp) || exp < 0 || exp > 60) errors.experience = "Enter years of experience (0–60).";
    if (!(Number(v.hourlyRate) > 0)) errors.hourlyRate = "Enter an hourly rate above 0.";
    if (v.certifications.length < 2) errors.certifications = "List a certification, or write “None yet”.";
    return { ok: !Object.keys(errors).length, errors };
  }

  function searchExperts(experts, { q = "", tag = "all", sort = "rec" }) {
    q = q.trim().toLowerCase(); tag = tag.toLowerCase();
    const terms = (e) => [...listFrom(e.services), ...listFrom(e.skills), ...listFrom(e.tools)].map((s) => s.toLowerCase());
    const score = (e) => (e.availability !== "busy" ? 1000 : 0) + (Number(e.rating) || 0) * 100 + Math.min(Number(e.experience) || 0, 30);
    const list = experts.filter((e) => (tag === "all" || terms(e).includes(tag)) &&
      (!q || `${e.fullName} ${e.headline || ""} ${terms(e).join(" ")}`.toLowerCase().includes(q)));
    return list.sort((a, b) =>
      sort === "name" ? String(a.fullName).localeCompare(String(b.fullName))
      : sort === "rating" ? (Number(b.rating) || 0) - (Number(a.rating) || 0) || String(a.fullName).localeCompare(String(b.fullName))
      : score(b) - score(a));
  }

  BA.domain.profile = { verifStatus, isListed, clientFields, professionalFields, validateClient, validateProfessional, searchExperts };
})(window.BA = window.BA || {});

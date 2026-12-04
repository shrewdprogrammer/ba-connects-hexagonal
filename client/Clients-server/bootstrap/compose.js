/* COMPOSITION ROOT (wiring) — the one place that knows both sides of the hexagon.
   1. checks every outbound adapter really implements its port
   2. builds the application core around those adapters
   3. checks the core really offers every inbound port
   Returns the object the UI uses (BA.services). */
(function (BA) {
  BA.compose = function (ports) {
    const { out, assertImplements } = BA.ports;
    Object.keys(out).forEach((name) => assertImplements("Outbound port", name, ports[name], out[name]));

    const S = {};
    const ctx = { ports, S };
    // order matters: later services use S.audit / S.notifications / S.session from platformService
    ["platformService", "authService", "requestService", "userService"].forEach((n) => BA.app[n](ctx));

    const inn = BA.ports.in;
    Object.keys(inn).forEach((name) => assertImplements("Inbound port", name, name === "values" ? S : S[name], inn[name]));
    return S;
  };
})(window.BA = window.BA || {});

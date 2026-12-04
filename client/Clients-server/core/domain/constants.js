/* DOMAIN — business vocabulary. Pure: no imports, no I/O, no framework. */
(function (BA) {
  const DEFAULT_SERVICES = [
    "Data Cleaning", "Data Analysis", "Data Visualization", "Business Intelligence",
    "Statistical Analysis", "Predictive Modeling", "Dashboard Development",
    "Business Strategy Analytics", "Sales & Demand Forecasting",
    "Market & Customer Research", "Process Optimization", "KPI & Performance Reporting"
  ];
  const STAGES = ["Accepted", "Work started", "Delivered", "Completed"];
  const PLATFORM_FEE_RATE = 0.10;
  const DASHBOARDS = { client: "client-dashboard.html", professional: "professional-dashboard.html", admin: "admin-dashboard.html" };

  BA.domain = BA.domain || {};
  BA.domain.constants = { DEFAULT_SERVICES, STAGES, PLATFORM_FEE_RATE, DASHBOARDS };
})(window.BA = window.BA || {});

const API = {
  base: window.API_URL || "/api",

  token() {
    return localStorage.getItem("fepru_token");
  },

  setToken(token) {
    localStorage.setItem("fepru_token", token);
  },

  clear() {
    localStorage.removeItem("fepru_token");
  },

  async call(path, { method = "GET", body } = {}) {
    const headers = { "Content-Type": "application/json" };
    if (this.token()) headers.Authorization = "Bearer " + this.token();
    let res;
    try {
      res = await fetch(this.base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    } catch {
      throw new Error("Cannot reach the server. Is the backend running?");
    }
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && this.token()) {
      this.clear();
      location.hash = "#/login";
    }
    if (!res.ok) throw new Error(data.error || "Request failed.");
    return data;
  },

  plans: () => API.call("/plans"),
  claim: sessionId => API.call("/auth/claim", { method: "POST", body: { sessionId } }),
  register: body => API.call("/auth/register", { method: "POST", body }),
  login: body => API.call("/auth/login", { method: "POST", body }),
  me: () => API.call("/auth/me"),
  entries: () => API.call("/entries"),
  importRows: rows => API.call("/entries/import", { method: "POST", body: { rows } }),
  loadSample: () => API.call("/entries/sample", { method: "POST" }),
  clearEntries: () => API.call("/entries", { method: "DELETE" }),
  runAudit: () => API.call("/audits/run", { method: "POST" }),
  audits: () => API.call("/audits"),
  audit: id => API.call("/audits/" + id),
  setFinding: (audit, id, status) => API.call(`/audits/${audit}/findings/${id}`, { method: "PATCH", body: { status } }),
  exportData: () => API.call("/entries/export"),
  advisor: () => API.call("/advisor"),
  saveProfile: body => API.call("/profile", { method: "PUT", body }),
  ask: question => API.call("/ask", { method: "POST", body: { question } }),
  deleteAccount: password => API.call("/account", { method: "DELETE", body: { password } }),
  overview: (year, compare) => API.call(`/analytics/overview?year=${year || ""}&compare=${compare || ""}`),
  logs: () => API.call("/logs")
};

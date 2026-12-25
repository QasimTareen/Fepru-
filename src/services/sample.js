const rng = seed => () => {
  seed |= 0;
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const CLIENTS = ["Indus Retail", "Karachi Textiles", "Punjab Agro", "Metro Clinics"];
const COSTS = [
  ["Habib Traders", "Supplies"],
  ["Indus Logistics", "Logistics"],
  ["Sapphire Services", "Marketing"],
  ["Punjab Utilities", "Utilities"],
  ["Lahore Office Mart", "Rent"],
  ["Crescent Payroll", "Payroll"]
];

const pad = n => String(n).padStart(2, "0");

const weekday = (y, m, d) => {
  const date = new Date(Date.UTC(y, m - 1, d));
  while (date.getUTCDay() % 6 === 0) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
};

module.exports = () => {
  const r = rng(11);
  const rows = [];
  [2025, 2026].forEach((year, yi) => {
    for (let m = 1; m <= 12; m++) {
      const season = 1 + 0.12 * Math.sin((m / 12) * Math.PI * 2);
      const growth = yi === 0 ? 1 : 1.32;
      CLIENTS.slice(0, 3).forEach((client, i) => {
        rows.push({
          ref: `INV-${year}${pad(m)}-${i + 1}`,
          date: weekday(year, m, 3 + i * 7),
          vendor: client,
          category: i === 2 ? "Services" : "Sales",
          type: "revenue",
          amount: Math.round((850000 + r() * 400000) * season * growth)
        });
      });
      COSTS.forEach(([vendor, category], i) => {
        rows.push({
          ref: `JV-${year}${pad(m)}-${i + 1}`,
          date: weekday(year, m, 4 + i * 4),
          vendor,
          category,
          type: "expense",
          amount: Math.round((180000 + r() * 160000) * (yi === 0 ? 1 : 1.08))
        });
      });
    }
  });
  rows.push(
    { ref: "JV-202606-9", date: "2026-06-12", vendor: "Habib Traders", category: "Supplies", type: "expense", amount: rows.find(e => e.ref === "JV-202606-1").amount },
    { ref: "JV-202609-9", date: "2026-09-14", vendor: "Metro Consultants", category: "Marketing", type: "expense", amount: 2450000 },
    { ref: "JV-202610-9", date: "2026-10-22", vendor: "Indus Logistics", category: "Logistics", type: "expense", amount: 900000 },
    { ref: "JV-202611-9", date: "2026-11-28", vendor: "Crescent Payroll", category: "Payroll", type: "expense", amount: 460000 }
  );
  return rows;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Always turn input into a trimmed string. This also blocks MongoDB query injection.
const text = (value, max) => (typeof value === "string" || typeof value === "number" ? String(value).trim().slice(0, max) : "");

const realDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(d + "T00:00:00Z").toJSON()?.startsWith(d);

const cleanRow = r => {
  const row = {
    ref: text(r?.ref || r?.id, 40),
    date: text(r?.date, 10),
    vendor: text(r?.vendor, 80),
    category: text(r?.category, 40) || "General",
    type: text(r?.type, 10).toLowerCase(),
    amount: Number(r?.amount)
  };
  const ok = row.ref && row.vendor && realDate(row.date) && ["revenue", "expense"].includes(row.type) && Number.isFinite(row.amount) && row.amount > 0;
  return ok ? row : null;
};

module.exports = { EMAIL, text, cleanRow };

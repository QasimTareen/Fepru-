// All profit calculations. No database here, so it is easy to test.
const sum = (rows, key) => rows.reduce((s, r) => s + r[key], 0);
const change = (now, before) => (before ? ((now - before) / Math.abs(before)) * 100 : null);

const totals = rows => {
  const revenue = sum(rows.filter(r => r.type === "revenue"), "amount");
  const expense = sum(rows.filter(r => r.type === "expense"), "amount");
  const profit = revenue - expense;
  return { revenue, expense, profit, margin: revenue ? (profit / revenue) * 100 : 0 };
};

const monthly = rows => Array.from({ length: 12 }, (_, i) => {
  const month = String(i + 1).padStart(2, "0");
  return { month: i + 1, ...totals(rows.filter(r => r.date.slice(5, 7) === month)) };
});

const top = (rows, type, key) => {
  const map = new Map();
  rows.filter(r => r.type === type).forEach(r => map.set(r[key], (map.get(r[key]) || 0) + r.amount));
  return [...map].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total).slice(0, 6);
};

module.exports = (entries, wantedYear, wantedCompare) => {
  if (!entries.length) return { years: [], empty: true };
  const byYear = new Map();
  entries.forEach(e => {
    const y = Number(e.date.slice(0, 4));
    if (!byYear.has(y)) byYear.set(y, []);
    byYear.get(y).push(e);
  });
  const years = [...byYear.keys()].sort();
  const year = byYear.has(Number(wantedYear)) ? Number(wantedYear) : years.at(-1);
  const asked = Number(wantedCompare);
  const compare = byYear.has(asked) && asked !== year ? asked : byYear.has(year - 1) ? year - 1 : null;

  const rows = byYear.get(year);
  const current = { months: monthly(rows), totals: totals(rows), expenseByCategory: top(rows, "expense", "category"), topClients: top(rows, "revenue", "vendor") };
  const previous = compare ? { months: monthly(byYear.get(compare)), totals: totals(byYear.get(compare)) } : null;
  const delta = previous && Object.fromEntries(["revenue", "expense", "profit"].map(k => [k, change(current.totals[k], previous.totals[k])]));

  let verdict = `In ${year} the business made a ${current.totals.profit >= 0 ? "profit" : "loss"} of PKR ${Math.round(Math.abs(current.totals.profit)).toLocaleString("en-PK")}.`;
  if (delta?.profit != null) {
    verdict += delta.profit >= 10 ? ` Profit grew ${delta.profit.toFixed(1)}% against ${compare}.`
      : delta.profit <= -10 ? ` Profit fell ${Math.abs(delta.profit).toFixed(1)}% against ${compare}. Costs need attention.`
      : ` Profit is steady against ${compare}.`;
  }

  return { empty: false, years, year, compare, current, previous, change: delta, verdict, history: years.map(y => ({ year: y, ...totals(byYear.get(y)) })) };
};

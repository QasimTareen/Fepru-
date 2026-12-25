// The audit rules. Plain maths, so every flag can be explained.
const stats = rows => {
  const mean = rows.reduce((s, e) => s + e.amount, 0) / (rows.length || 1);
  const sd = Math.sqrt(rows.reduce((s, e) => s + (e.amount - mean) ** 2, 0) / (rows.length || 1)) || 1;
  return { mean, sd };
};

// Same vendor, amount and month. A fixed rent paid every month is not a duplicate.
const duplicateKey = e => `${e.type}|${e.vendor}|${e.amount}|${e.date.slice(0, 7)}`;

module.exports = entries => {
  const byType = {
    revenue: stats(entries.filter(e => e.type === "revenue")),
    expense: stats(entries.filter(e => e.type === "expense"))
  };
  const seen = new Map();
  entries.forEach(e => seen.set(duplicateKey(e), (seen.get(duplicateKey(e)) || 0) + 1));

  const rules = [
    { weight: 40, text: "Statistical outlier (z-score above 2.5 for its type)", test: e => Math.abs(e.amount - byType[e.type].mean) / byType[e.type].sd > 2.5 },
    { weight: 30, text: "Possible duplicate: same vendor, amount and month", test: e => seen.get(duplicateKey(e)) > 1 },
    { weight: 20, text: "Round-sum entry of PKR 500,000 or more", test: e => e.amount >= 500000 && e.amount % 50000 === 0 },
    { weight: 15, text: "Dated on a weekend", test: e => [0, 6].includes(new Date(e.date + "T00:00:00Z").getUTCDay()) }
  ];

  return entries
    .map(entry => {
      const hits = rules.filter(r => r.test(entry));
      const score = hits.reduce((s, r) => s + r.weight, 0);
      return { ...entry, score, level: score >= 40 ? "high" : score >= 20 ? "medium" : "low", reasons: hits.map(r => r.text) };
    })
    .filter(f => f.score > 0)
    .sort((a, b) => b.score - a.score || b.amount - a.amount);
};

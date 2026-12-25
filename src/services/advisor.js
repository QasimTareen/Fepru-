// Two kinds of advice: fixed rules (always works) and an AI model (optional).
const config = require("../config");

const INDUSTRIES = {
  retail: "Count stock every month and match it with purchase invoices.",
  manufacturing: "Track raw material wastage and reconcile it with production records.",
  services: "Match every invoice to a signed contract or timesheet and chase late receivables.",
  healthcare: "Reconcile billing with patient records and restrict access to financial data.",
  technology: "Review subscriptions and cloud bills monthly and separate project costs.",
  other: "Keep a supporting document for every entry."
};

const tips = (overview, profile, audit) => {
  if (overview.empty) return ["Import your ledger or load sample data first."];
  const { totals, expenseByCategory } = overview.current;
  const list = [];
  const gap = profile.targetMargin - totals.margin;
  list.push(gap > 0
    ? `Margin is ${totals.margin.toFixed(1)}%, below your ${profile.targetMargin}% target. You need PKR ${Math.round((gap / 100) * totals.revenue).toLocaleString("en-PK")} more profit at the same revenue.`
    : `Margin is ${totals.margin.toFixed(1)}%, meeting your ${profile.targetMargin}% target.`);
  if (expenseByCategory[0]) {
    const { name, total } = expenseByCategory[0];
    list.push(`${name} is your largest cost (${((total / totals.expense) * 100).toFixed(0)}% of expenses). Review it first.`);
  }
  if (overview.change?.expense > overview.change?.revenue) list.push("Expenses are growing faster than revenue.");
  if (!audit) list.push("Run your first audit to check for duplicates and unusual entries.");
  else if (audit.high) list.push(`Verify the ${audit.high} high-risk entries from the last audit against their invoices.`);
  list.push(INDUSTRIES[profile.industry]);
  return list;
};

// Only totals and category names are sent. No organisation, vendor or client names.
const summary = (overview, profile, audit) => ({
  currency: "PKR",
  company: profile,
  year: overview.year,
  comparedWith: overview.compare,
  totals: overview.current?.totals,
  changePercent: overview.change,
  monthlyProfit: overview.current?.months.map(m => m.profit),
  expenseByCategory: overview.current?.expenseByCategory,
  lastAudit: audit && { entries: audit.total, flagged: audit.flagged, highRisk: audit.high, exposure: audit.exposure }
});

const busy = () => Object.assign(new Error("The AI service is busy. Please try again."), { status: 502 });

const ask = async (question, data) => {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(60000),
    headers: { Authorization: `Bearer ${config.groqKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: config.groqModel,
      temperature: 0.2,
      max_tokens: 3000,
      messages: [
        { role: "system", content: "You are an internal audit assistant. Answer only about audit, accounting and business performance. Use only the figures given and do not invent numbers or benchmarks. Give short, practical steps in plain text without markdown. Say that a qualified auditor should confirm important decisions." },
        { role: "user", content: `Company figures: ${JSON.stringify(data)}\n\nQuestion: ${question}` }
      ]
    })
  });
  if (!res.ok) {
    console.error("AI error", res.status, await res.text()); // shows the reason in the terminal
    throw busy();
  }
  const answer = (await res.json()).choices?.[0]?.message?.content;
  if (!answer) throw busy();
  return answer;
};

module.exports = { INDUSTRIES, tips, summary, ask };
const plan = (id, name, price, entryLimit, aiPerDay, extra) => ({
  id, name, price, entryLimit, aiPerDay,
  perks: [`Store up to ${entryLimit.toLocaleString("en-US")} ledger entries`, `${aiPerDay} AI advisor questions a day`, ...extra]
});

const plans = [
  plan("starter", "Starter", 15000, 1000, 5, ["Audits, charts and year-on-year comparison", "Export or delete your data at any time"]),
  plan("business", "Business", 49000, 10000, 25, ["Everything in Starter", "For growing finance teams"]),
  plan("enterprise", "Enterprise", 149000, 50000, 50, ["Everything in Business", "Priority support"])
];

module.exports = { plans, findPlan: id => plans.find(p => p.id === id) };

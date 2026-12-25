const test = require("node:test");
const assert = require("node:assert");
const runRules = require("../src/services/audit");
const analyse = require("../src/services/analytics");
const sample = require("../src/services/sample");

const row = (ref, date, type, amount, vendor = "A") => ({ ref, date, type, amount, vendor, category: "General" });

test("profit, margin and yearly change", () => {
  const o = analyse([row("1", "2025-01-06", "revenue", 100), row("2", "2026-01-06", "revenue", 200), row("3", "2026-02-06", "expense", 50)]);
  assert.deepStrictEqual(o.current.totals, { revenue: 200, expense: 50, profit: 150, margin: 75 });
  assert.strictEqual(o.change.profit, 50);
});

test("same payment in the same month is a duplicate, monthly rent is not", () => {
  const dup = runRules([row("1", "2026-01-05", "expense", 100), row("2", "2026-01-06", "expense", 100)]);
  assert.strictEqual(dup.length, 2);
  const rent = runRules([row("1", "2026-01-05", "expense", 100), row("2", "2026-02-05", "expense", 100)]);
  assert.strictEqual(rent.length, 0);
});

test("sample data contains findings to show in the demo", () => {
  assert.ok(runRules(sample()).some(f => f.level === "high"));
});

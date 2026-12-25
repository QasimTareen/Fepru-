// Store, import, export and delete ledger data.
const router = require("express").Router();
const { fail } = require("../middleware");
const { log } = require("../db");
const { findPlan } = require("../plans");
const { cleanRow } = require("../services/validate");
const readLedger = require("../services/ledger");
const sample = require("../services/sample");
const cipher = require("../crypto");

const save = async (req, res, rows, label) => {
  const { _id: accountId, email, plan } = req.account;
  const entries = req.db.collection("entries");
  const { entryLimit } = findPlan(plan);

  const unique = [...new Map(rows.map(r => [r.ref, r])).values()]; // same ref twice = last one wins
  const existing = await entries.countDocuments({ accountId, ref: { $in: unique.map(r => r.ref) } });
  if ((await entries.countDocuments({ accountId })) + unique.length - existing > entryLimit) {
    throw fail(403, `Your plan stores up to ${entryLimit.toLocaleString("en-US")} entries.`);
  }

  const { encrypt } = cipher(accountId);
  await entries.bulkWrite(unique.map(r => ({
    replaceOne: { filter: { accountId, ref: r.ref }, replacement: { ...r, accountId, vendor: encrypt(r.vendor) }, upsert: true }
  })));
  await log(req.db, accountId, email, `${label}: ${unique.length} entries saved`);
  res.status(201).json({ saved: unique.length });
};

router.get("/", async (req, res) => {
  const all = await readLedger(req.db, req.account._id);
  res.json({ entries: all.slice(0, 200), total: all.length });
});

router.post("/import", async (req, res) => {
  const input = Array.isArray(req.body.rows) ? req.body.rows : [];
  if (!input.length || input.length > 10000) throw fail(400, "Send between 1 and 10,000 rows.");
  const rows = input.map(cleanRow);
  const bad = rows.indexOf(null);
  if (bad !== -1) throw fail(400, `Row ${bad + 1} is invalid. Use id, date (YYYY-MM-DD), vendor, category, type (revenue or expense) and a positive amount.`);
  await save(req, res, rows, "Imported data");
});

router.post("/sample", (req, res) => save(req, res, sample(), "Loaded sample data"));

router.get("/export", async (req, res) => {
  const columns = ["ref", "date", "vendor", "category", "type", "amount"];
  // Quote every cell; the leading ' stops spreadsheet programs running text as a formula.
  const cell = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
  const rows = await readLedger(req.db, req.account._id);
  await log(req.db, req.account._id, req.account.email, "Exported data");
  res.json({ csv: [columns.join(","), ...rows.map(r => columns.map(c => cell(r[c])).join(","))].join("\n") });
});

router.delete("/", async (req, res) => {
  const { deletedCount } = await req.db.collection("entries").deleteMany({ accountId: req.account._id });
  await log(req.db, req.account._id, req.account.email, `Deleted ${deletedCount} entries`);
  res.json({ deleted: deletedCount });
});

module.exports = router;

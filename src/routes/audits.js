// Run audits, show history, update findings.
const router = require("express").Router();
const { ObjectId } = require("mongodb");
const { fail } = require("../middleware");
const { log } = require("../db");
const runRules = require("../services/audit");
const readLedger = require("../services/ledger");
const cipher = require("../crypto");

const STATUSES = ["Open", "Reviewed", "Escalated"];
const summary = a => ({ id: String(a._id), created_at: a.createdAt, total: a.total, flagged: a.flagged, high: a.high, exposure: a.exposure });

// The accountId filter means nobody can open another company's audit by guessing its id.
const findAudit = async req => {
  const audit = ObjectId.isValid(req.params.id) &&
    await req.db.collection("audits").findOne({ _id: new ObjectId(req.params.id), accountId: req.account._id });
  if (!audit) throw fail(404, "Audit not found.");
  return audit;
};

router.post("/run", async (req, res) => {
  const { _id: accountId, email } = req.account;
  const entries = await readLedger(req.db, accountId);
  if (!entries.length) throw fail(400, "Add some data before running an audit.");

  const found = runRules(entries);
  const high = found.filter(f => f.level === "high");
  const { encrypt } = cipher(accountId);
  const audit = {
    accountId,
    createdAt: new Date(),
    total: entries.length,
    flagged: found.length,
    high: high.length,
    exposure: high.reduce((s, f) => s + f.amount, 0),
    findings: found.slice(0, 500).map((f, i) => ({ ...f, id: i, vendor: encrypt(f.vendor), status: "Open" }))
  };
  await req.db.collection("audits").insertOne(audit);
  await log(req.db, accountId, email, `Ran audit: ${found.length} flagged of ${entries.length}`);
  res.status(201).json(summary(audit));
});

router.get("/", async (req, res) => {
  const list = await req.db.collection("audits").find({ accountId: req.account._id }, { projection: { findings: 0 } }).sort({ createdAt: -1 }).limit(50).toArray();
  res.json(list.map((a, i) => {
    const prev = list[i + 1];
    return { ...summary(a), change: prev ? { flagged: a.flagged - prev.flagged, high: a.high - prev.high, exposure: a.exposure - prev.exposure } : null };
  }));
});

router.get("/:id", async (req, res) => {
  const audit = await findAudit(req);
  const { decrypt } = cipher(req.account._id);
  res.json({ audit: summary(audit), findings: audit.findings.map(f => ({ ...f, vendor: decrypt(f.vendor) })) });
});

router.patch("/:id/findings/:finding", async (req, res) => {
  const { status } = req.body;
  if (!STATUSES.includes(status)) throw fail(400, "Invalid status.");
  const audit = await findAudit(req);
  const finding = audit.findings[Number(req.params.finding)];
  if (!finding) throw fail(404, "Finding not found.");
  await req.db.collection("audits").updateOne({ _id: audit._id }, { $set: { [`findings.${finding.id}.status`]: status } });
  await log(req.db, req.account._id, req.account.email, `Marked ${finding.ref} as ${status}`);
  res.json({ status });
});

module.exports = router;

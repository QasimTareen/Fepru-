// Charts, advice, AI questions and the activity log.
const router = require("express").Router();
const config = require("../config");
const { fail, limit } = require("../middleware");
const { findPlan } = require("../plans");
const { log } = require("../db");
const { text } = require("../services/validate");
const analyse = require("../services/analytics");
const readLedger = require("../services/ledger");
const advisor = require("../services/advisor");

const context = async req => {
  const overview = analyse(await readLedger(req.db, req.account._id), req.query.year, req.query.compare);
  const audit = await req.db.collection("audits").findOne({ accountId: req.account._id }, { sort: { createdAt: -1 }, projection: { findings: 0 } });
  return { overview, audit };
};

router.get("/analytics/overview", async (req, res) => res.json((await context(req)).overview));

router.get("/advisor", async (req, res) => {
  const { profile } = req.account;
  const { overview, audit } = await context(req);
  res.json({
    profile: profile || null,
    industries: Object.keys(advisor.INDUSTRIES),
    tips: profile ? advisor.tips(overview, profile, audit) : [],
    totals: overview.current?.totals || null,
    year: overview.year,
    aiOn: Boolean(config.groqKey)
  });
});

router.put("/profile", async (req, res) => {
  const profile = {
    industry: text(req.body.industry, 20),
    employees: Math.round(Number(req.body.employees)),
    targetMargin: Number(req.body.targetMargin)
  };
  if (!Object.hasOwn(advisor.INDUSTRIES, profile.industry) || !(profile.employees > 0) || !(profile.targetMargin >= 0 && profile.targetMargin < 100)) {
    throw fail(400, "Choose an industry, the number of employees and a target margin from 0 to 99.");
  }
  await req.db.collection("accounts").updateOne({ _id: req.account._id }, { $set: { profile } });
  res.json(profile);
});

router.post("/ask", async (req, res) => {
  const { _id, email, plan, profile } = req.account;
  const question = text(req.body.question, 500);
  if (!config.groqKey) throw fail(503, "The AI advisor is not switched on.");
  if (!profile || !question) throw fail(400, "Save your company profile and type a question.");
  await limit(req.db, `ai:${_id}`, findPlan(plan).aiPerDay, 86400);
  const { overview, audit } = await context(req);
  const answer = await advisor.ask(question, advisor.summary(overview, profile, audit));
  await log(req.db, _id, email, "Asked the AI advisor");
  res.json({ answer });
});

router.get("/logs", async (req, res) => {
  const logs = await req.db.collection("logs").find({ accountId: req.account._id }).sort({ at: -1 }).limit(100).toArray();
  res.json(logs.map(l => ({ who: l.who, action: l.action, created_at: l.at })));
});

module.exports = router;

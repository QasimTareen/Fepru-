// Plans, checkout, login and account deletion.
const router = require("express").Router();
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { ObjectId } = require("mongodb");
const config = require("../config");
const { plans, findPlan } = require("../plans");
const { auth, limit, fail } = require("../middleware");
const { log } = require("../db");
const { text, EMAIL } = require("../services/validate");

const stripe = config.stripeKey ? new (require("stripe"))(config.stripeKey) : null;

const profileOf = async (db, a) => ({
  org: a.org, name: a.name, email: a.email,
  planName: findPlan(a.plan).name,
  entryLimit: findPlan(a.plan).entryLimit,
  used: await db.collection("entries").countDocuments({ accountId: a._id })
});

// Creates the workspace and returns the generated password (shown only once).
const createAccount = async (db, signup, billing = {}) => {
  const slug = signup.org.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 20) || "workspace";
  const password = crypto.randomBytes(9).toString("base64url");
  const passwordHash = await bcrypt.hash(password, 10);
  for (let n = 1; ; n++) {
    const email = `${slug}${n > 1 ? n : ""}@fepru.app`;
    try {
      const { insertedId } = await db.collection("accounts").insertOne({ ...signup, ...billing, email, passwordHash, createdAt: new Date() });
      await log(db, insertedId, email, `Subscribed to the ${findPlan(signup.plan).name} plan`);
      return { workspaceEmail: email, password, plan: findPlan(signup.plan).name };
    } catch (err) {
      if (err.code !== 11000) throw err; // 11000 = email taken, try the next number
    }
  }
};

router.get("/plans", (req, res) => res.json(plans));

router.post("/auth/register", async (req, res) => {
  await limit(req.db, `register:${req.ip}`, 10, 3600);
  const signup = {
    org: text(req.body.org, 80),
    name: text(req.body.name, 60),
    contactEmail: text(req.body.contactEmail, 100).toLowerCase(),
    plan: findPlan(req.body.plan)?.id
  };
  if (signup.org.length < 2 || signup.name.length < 2) throw fail(400, "Enter your organisation and full name.");
  if (!EMAIL.test(signup.contactEmail)) throw fail(400, "Enter a valid contact email.");
  if (!signup.plan) throw fail(400, "Choose a subscription plan.");

  if (!stripe) return res.status(201).json(await createAccount(req.db, signup)); // demo mode

  const { insertedId } = await req.db.collection("signups").insertOne({ ...signup, createdAt: new Date() });
  const plan = findPlan(signup.plan);
  const site = `${req.protocol}://${req.get("host")}`;
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer_email: signup.contactEmail,
    client_reference_id: String(insertedId),
    line_items: [{
      quantity: 1,
      price_data: { currency: "pkr", unit_amount: plan.price * 100, recurring: { interval: "month" }, product_data: { name: `Fepru ${plan.name}` } }
    }],
    success_url: `${site}/?session_id={CHECKOUT_SESSION_ID}#/welcome`,
    cancel_url: `${site}/#/pricing`
  });
  res.status(201).json({ url: session.url });
});

// Called after Stripe redirects back. Stripe itself is asked whether the money was paid.
router.post("/auth/claim", async (req, res) => {
  if (!stripe) throw fail(400, "Payments are not switched on.");
  const session = await stripe.checkout.sessions.retrieve(text(req.body.sessionId, 200)).catch(() => null);
  if (session?.payment_status !== "paid") throw fail(402, "Payment not completed.");
  // Deleting the signup makes sure one payment can create only one workspace.
  const signup = await req.db.collection("signups").findOneAndDelete({ _id: new ObjectId(session.client_reference_id) });
  if (!signup) throw fail(409, "This workspace was already created. Please sign in.");
  const { _id, createdAt, ...details } = signup;
  res.status(201).json(await createAccount(req.db, details, { stripeSubscription: session.subscription }));
});

router.post("/auth/login", async (req, res) => {
  const email = text(req.body.email, 100).toLowerCase();
  await limit(req.db, `login:${req.ip}:${email}`, 8, 900);
  const account = await req.db.collection("accounts").findOne({ email });
  if (!account || !(await bcrypt.compare(String(req.body.password || ""), account.passwordHash))) {
    throw fail(401, "Incorrect email or password.");
  }
  if (stripe && account.stripeSubscription) {
    const { status } = await stripe.subscriptions.retrieve(account.stripeSubscription);
    if (!["active", "trialing"].includes(status)) throw fail(402, "Your subscription is not active.");
  }
  await log(req.db, account._id, email, "Signed in");
  const token = jwt.sign({ id: String(account._id) }, config.jwtSecret, { expiresIn: "8h" });
  res.json({ token, user: await profileOf(req.db, account) });
});

router.get("/auth/me", auth, async (req, res) => res.json(await profileOf(req.db, req.account)));

// The customer can leave at any time: cancel billing and erase everything.
router.delete("/account", auth, async (req, res) => {
  const { _id, passwordHash, stripeSubscription } = req.account;
  if (!(await bcrypt.compare(String(req.body.password || ""), passwordHash))) throw fail(403, "Incorrect password.");
  if (stripe && stripeSubscription) await stripe.subscriptions.cancel(stripeSubscription);
  await Promise.all(["entries", "audits", "logs"].map(c => req.db.collection(c).deleteMany({ accountId: _id })));
  await req.db.collection("accounts").deleteOne({ _id });
  res.json({ deleted: true });
});

module.exports = router;

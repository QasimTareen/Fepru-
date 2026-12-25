const jwt = require("jsonwebtoken");
const { ObjectId } = require("mongodb");
const config = require("./config");

const fail = (status, message) => Object.assign(new Error(message), { status });

// Protects a route: checks the token and loads the account into req.account.
const auth = async (req, res, next) => {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  let id;
  try { id = jwt.verify(token, config.jwtSecret).id; } catch { throw fail(401, "Please sign in again."); }
  req.account = await req.db.collection("accounts").findOne({ _id: new ObjectId(id) });
  if (!req.account) throw fail(401, "Account not found.");
  next();
};

// Allows `max` calls per time window. Counted in MongoDB so it also works on serverless.
const limit = async (db, key, max, seconds) => {
  const slot = Math.floor(Date.now() / (seconds * 1000));
  const hit = await db.collection("hits").findOneAndUpdate(
    { _id: `${key}:${slot}` },
    { $inc: { n: 1 }, $setOnInsert: { expiresAt: new Date((slot + 1) * seconds * 1000) } },
    { upsert: true, returnDocument: "after" }
  );
  if (hit.n > max) throw fail(429, "Too many attempts. Please try again later.");
};

module.exports = { auth, limit, fail };

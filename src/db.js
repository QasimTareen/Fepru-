const { MongoClient } = require("mongodb");
const config = require("./config");

let ready; // reused between requests so serverless does not reconnect every time

const open = async () => {
  const db = (await new MongoClient(config.mongoUri).connect()).db();
  await Promise.all([
    db.collection("accounts").createIndex({ email: 1 }, { unique: true }),
    db.collection("entries").createIndex({ accountId: 1, ref: 1 }, { unique: true }),
    db.collection("audits").createIndex({ accountId: 1, createdAt: -1 }),
    db.collection("logs").createIndex({ accountId: 1, at: -1 }),
    db.collection("hits").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
  ]);
  return db;
};

const connect = () => (ready ??= open().catch(err => { ready = undefined; throw err; }));
const log = (db, accountId, who, action) => db.collection("logs").insertOne({ accountId, who, action, at: new Date() });

module.exports = { connect, log };

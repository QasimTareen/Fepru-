// All reading of ledger entries goes through here, always filtered by account.
const cipher = require("../crypto");

module.exports = async (db, accountId) => {
  const { decrypt } = cipher(accountId);
  const rows = await db.collection("entries").find({ accountId }, { projection: { _id: 0, accountId: 0 } }).sort({ date: -1, ref: 1 }).toArray();
  return rows.map(r => ({ ...r, vendor: decrypt(r.vendor) }));
};

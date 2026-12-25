// AES-256-GCM encryption for vendor and client names. Each account gets its own key.
const crypto = require("crypto");
const config = require("./config");

const keyFor = accountId => crypto.hkdfSync("sha256", Buffer.from(config.dataKey, "hex"), String(accountId), "fepru-entries", 32);

module.exports = accountId => {
  const key = Buffer.from(keyFor(accountId));
  return {
    encrypt(text) {
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
      const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
      return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
    },
    decrypt(value) {
      const raw = Buffer.from(value, "base64");
      const decipher = crypto.createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
      decipher.setAuthTag(raw.subarray(12, 28));
      return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
    }
  };
};

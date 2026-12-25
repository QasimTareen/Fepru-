// Entry point. Vercel imports `app`; on your laptop `npm start` also opens a port.
try { process.loadEnvFile(); } catch {} // reads .env locally; Vercel sets variables itself
if (!process.env.VERCEL) require("dns").setServers(["8.8.8.8", "1.1.1.1"]); // use public DNS on my laptop
const path = require("path");
const express = require("express");
const { connect } = require("./src/db");
const { auth } = require("./src/middleware");

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express.static(path.join(__dirname, "public"))); // Vercel serves /public itself

app.use("/api", express.json({ limit: "4mb" }), async (req, res, next) => {
  req.body ??= {};
  res.set("Cache-Control", "no-store");
  req.db = await connect();
  next();
});

app.use("/api", require("./src/routes/account"));
app.use("/api/entries", auth, require("./src/routes/entries"));
app.use("/api/audits", auth, require("./src/routes/audits"));
app.use("/api", auth, require("./src/routes/insights"));
app.use("/api", (req, res) => res.status(404).json({ error: "Not found." }));

app.use((err, req, res, next) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : "Something went wrong on the server." });
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Fepru running at http://localhost:${port}`));
}
module.exports = app;
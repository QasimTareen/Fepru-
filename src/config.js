const need = (name, pattern) => {
  const value = process.env[name] || "";
  if (!pattern.test(value)) throw new Error(`Set the ${name} environment variable (see .env.example).`);
  return value;
};

// Getters, so a missing value gives a clear error at the moment it is needed.
module.exports = {
  get mongoUri() { return need("MONGODB_URI", /^mongodb(\+srv)?:\/\//); },
  get jwtSecret() { return need("JWT_SECRET", /^.{32,}$/); },
  get dataKey() { return need("DATA_KEY", /^[0-9a-f]{64}$/i); },
  stripeKey: process.env.STRIPE_SECRET_KEY,
  groqKey: process.env.GROQ_API_KEY,
  groqModel: process.env.GROQ_MODEL || "openai/gpt-oss-120b"
};

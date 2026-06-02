const crypto = require("crypto");

function secureRoll() {
  return crypto.randomInt(1, 7);
}

function securePercentUnder(percent) {
  if (percent < 0 || percent > 100) {
    throw new Error("Percent must be between 0 and 100");
  }

  return crypto.randomInt(0, 10000) < percent * 100;
}

function secureToken() {
  return crypto.randomBytes(32).toString("hex");
}

module.exports = { secureRoll, securePercentUnder, secureToken };

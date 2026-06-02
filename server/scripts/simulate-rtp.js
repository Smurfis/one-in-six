const { secureRoll, securePercentUnder } = require("../src/engine/rng");
const { getModeConfig, getMultiplier, resolveWin } = require("../src/engine/game");

function readArg(name, fallback) {
  const prefix = `--${name}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? Number(match.slice(prefix.length)) : fallback;
}

function simulateRTP(rounds = 1000000, cashoutPercent = 100, mode = "classic") {
  let totalBet = 0;
  let totalPayout = 0;
  const bet = 100;
  const streakCounts = new Map();
  const modeConfig = getModeConfig(mode);

  for (let i = 0; i < rounds; i += 1) {
    totalBet += bet;
    let streak = 0;

    while (true) {
      const rolls = Array.from({ length: modeConfig.diceCount }, () => secureRoll());

      if (resolveWin(rolls, modeConfig.id)) {
        streak += 1;
      } else {
        streak = 0;
        break;
      }

      if (securePercentUnder(cashoutPercent)) {
        break;
      }
    }

    streakCounts.set(streak, (streakCounts.get(streak) || 0) + 1);
    totalPayout += Math.floor(bet * getMultiplier(streak, modeConfig.id));
  }

  return {
    rounds,
    cashoutPercent,
    mode: modeConfig.id,
    multipliers: modeConfig.multipliers,
    totalBet,
    totalPayout,
    RTP: totalPayout / totalBet,
    houseEdge: 1 - totalPayout / totalBet,
    streakCounts: Object.fromEntries([...streakCounts.entries()].sort((a, b) => a[0] - b[0]))
  };
}

if (require.main === module) {
  const rounds = readArg("rounds", 1000000);
  const cashoutPercent = readArg("cashout-percent", 100);
  const modeArg = process.argv.find((arg) => arg.startsWith("--mode="));
  const mode = modeArg ? modeArg.slice("--mode=".length) : "classic";
  console.log(JSON.stringify(simulateRTP(rounds, cashoutPercent, mode), null, 2));
}

module.exports = { simulateRTP };

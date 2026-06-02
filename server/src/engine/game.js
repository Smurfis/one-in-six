const gameModes = {
  classic: {
    id: "classic",
    label: "Classic",
    diceCount: 1,
    multipliers: [5.7, 18, 72, 360]
  },
  double_odds: {
    id: "double_odds",
    label: "Double Odds",
    diceCount: 2,
    multipliers: [3.1, 8.5, 28, 120]
  },
  double_sixes: {
    id: "double_sixes",
    label: "Double Sixes",
    diceCount: 2,
    multipliers: [10, 60, 300, 1000]
  }
};

const multipliers = gameModes.classic.multipliers;

function normalizeMode(mode) {
  return gameModes[mode] ? mode : "classic";
}

function getModeConfig(mode) {
  return gameModes[normalizeMode(mode)];
}

function resolveWin(rolls, mode) {
  const values = Array.isArray(rolls) ? rolls : [rolls];
  const normalizedMode = normalizeMode(mode);

  if (normalizedMode === "double_odds") {
    return values.some((roll) => roll === 6);
  }

  if (normalizedMode === "double_sixes") {
    return values.length >= 2 && values.every((roll) => roll === 6);
  }

  return values[0] === 6;
}

function resolveRoll(rolls, round) {
  if (resolveWin(rolls, round.game_mode)) {
    round.streak += 1;
    return { status: "win_continue", streak: round.streak };
  }

  return { status: "loss", streak: round.streak };
}

function getMultiplier(streak, mode = "classic") {
  if (streak < 1) {
    return 0;
  }

  const table = getModeConfig(mode).multipliers;
  return table[Math.min(streak - 1, table.length - 1)];
}

module.exports = {
  gameModes,
  multipliers,
  normalizeMode,
  getModeConfig,
  resolveWin,
  resolveRoll,
  getMultiplier
};

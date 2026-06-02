const { secureToken } = require("./engine/rng");

const state = {
  nextUserId: 1,
  nextRoundId: 1,
  users: new Map(),
  usersByName: new Map(),
  usersByToken: new Map(),
  rounds: new Map(),
  logs: [],
  rtp: {
    totalBet: 0,
    totalPayout: 0
  }
};

function isMemoryMode() {
  return process.env.USE_MEMORY_DB === "true";
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    balance: user.balance
  };
}

function publicRound(round) {
  return {
    id: round.id,
    bet_amount: round.bet_amount,
    streak: round.streak,
    status: round.status,
    game_mode: round.game_mode || "classic",
    dice_count: round.dice_count || 1
  };
}

function createDemoUser(username) {
  const existingId = state.usersByName.get(username);
  const token = secureToken();

  if (existingId) {
    const existing = state.users.get(existingId);
    if (existing.session_token) {
      state.usersByToken.delete(existing.session_token);
    }
    existing.session_token = token;
    state.usersByToken.set(token, existing.id);
    return { user: { ...publicUser(existing), session_token: token }, sessionToken: token };
  }

  const user = {
    id: state.nextUserId,
    username,
    balance: 1000,
    session_token: token
  };
  state.nextUserId += 1;
  state.users.set(user.id, user);
  state.usersByName.set(username, user.id);
  state.usersByToken.set(token, user.id);

  return { user: { ...publicUser(user), session_token: token }, sessionToken: token };
}

function getUserByToken(token) {
  const userId = state.usersByToken.get(token);
  const user = userId ? state.users.get(userId) : null;
  return user ? publicUser(user) : null;
}

function getActiveRound(userId) {
  for (const round of state.rounds.values()) {
    if (round.user_id === userId && round.status === "active") {
      return publicRound(round);
    }
  }
  return null;
}

function getMutableUser(userId) {
  return state.users.get(userId);
}

function addCredits(userId, amount) {
  const user = getMutableUser(userId);
  if (!user) {
    const error = new Error("Invalid session token");
    error.status = 401;
    throw error;
  }

  user.balance += amount;
  return publicUser(user);
}

function getMutableRound(roundId, userId) {
  const round = state.rounds.get(roundId);
  if (!round || round.user_id !== userId || round.status !== "active") {
    return null;
  }
  return round;
}

function createRound(userId, betAmount, modeConfig) {
  const user = getMutableUser(userId);
  const activeRound = getActiveRound(userId);

  if (activeRound) {
    const error = new Error("Finish the active round before placing another bet");
    error.status = 409;
    throw error;
  }

  if (!user || user.balance < betAmount) {
    const error = new Error("Insufficient virtual credits");
    error.status = 400;
    throw error;
  }

  user.balance -= betAmount;

  const round = {
    id: state.nextRoundId,
    user_id: userId,
    bet_amount: betAmount,
    streak: 0,
    status: "active",
    game_mode: modeConfig.id,
    dice_count: modeConfig.diceCount
  };
  state.nextRoundId += 1;
  state.rounds.set(round.id, round);
  state.logs.push({ round_id: round.id, roll_result: null, payout: 0, event_type: "bet" });
  state.rtp.totalBet += betAmount;

  return { user: publicUser(user), round: publicRound(round) };
}

function logEvent(roundId, rollResult, payout, eventType) {
  state.logs.push({
    round_id: roundId,
    roll_result: rollResult,
    payout,
    event_type: eventType
  });
}

function getRtp() {
  const { totalBet, totalPayout } = state.rtp;
  return {
    totalBet,
    totalPayout,
    rtp: totalBet > 0 ? totalPayout / totalBet : 0,
    houseEdge: totalBet > 0 ? 1 - totalPayout / totalBet : 0
  };
}

module.exports = {
  state,
  isMemoryMode,
  publicUser,
  publicRound,
  createDemoUser,
  getUserByToken,
  getActiveRound,
  getMutableUser,
  addCredits,
  getMutableRound,
  createRound,
  logEvent,
  getRtp
};

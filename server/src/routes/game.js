const express = require("express");
const { requireUser } = require("../middleware/auth");
const { withTransaction } = require("../db/transaction");
const { secureRoll } = require("../engine/rng");
const { getModeConfig, normalizeMode, resolveRoll, getMultiplier } = require("../engine/game");
const {
  createRound,
  getMutableRound,
  getMutableUser,
  isMemoryMode,
  logEvent,
  publicRound,
  publicUser,
  state
} = require("../memoryStore");

const router = express.Router();

function parseBetAmount(value) {
  const amount = Number(value);
  if (!Number.isInteger(amount) || amount <= 0 || amount > 1000000) {
    const error = new Error("Bet amount must be a positive integer up to 1000000");
    error.status = 400;
    throw error;
  }
  return amount;
}

function parseGameMode(value) {
  return normalizeMode(String(value || "classic"));
}

function rollForMode(modeConfig) {
  return Array.from({ length: modeConfig.diceCount }, () => secureRoll());
}

function firstRollValue(rolls) {
  return Array.isArray(rolls) ? rolls[0] : rolls;
}

router.post("/bet", requireUser, async (req, res, next) => {
  try {
    const betAmount = parseBetAmount(req.body.amount);
    const modeConfig = getModeConfig(parseGameMode(req.body.gameMode));

    if (isMemoryMode()) {
      res.status(201).json(createRound(req.user.id, betAmount, modeConfig));
      return;
    }

    const payload = await withTransaction(async (client) => {
      const active = await client.query(
        "SELECT id FROM rounds WHERE user_id = $1 AND status = 'active' LIMIT 1",
        [req.user.id]
      );

      if (active.rowCount > 0) {
        const error = new Error("Finish the active round before placing another bet");
        error.status = 409;
        throw error;
      }

      const userResult = await client.query(
        "SELECT id, username, balance FROM users WHERE id = $1 FOR UPDATE",
        [req.user.id]
      );
      const user = userResult.rows[0];

      if (Number(user.balance) < betAmount) {
        const error = new Error("Insufficient virtual credits");
        error.status = 400;
        throw error;
      }

      const updatedUser = await client.query(
        "UPDATE users SET balance = balance - $1 WHERE id = $2 RETURNING id, username, balance",
        [betAmount, req.user.id]
      );

      const roundResult = await client.query(
        `INSERT INTO rounds (user_id, bet_amount, game_mode, dice_count, status)
         VALUES ($1, $2, $3, $4, 'active')
         RETURNING id, bet_amount, streak, game_mode, dice_count, status`,
        [req.user.id, betAmount, modeConfig.id, modeConfig.diceCount]
      );

      await client.query(
        "INSERT INTO game_logs (round_id, roll_result, payout, event_type) VALUES ($1, NULL, 0, 'bet')",
        [roundResult.rows[0].id]
      );

      await client.query(
        "UPDATE rtp_stats SET total_bet = total_bet + $1 WHERE id = 1",
        [betAmount]
      );

      return { user: updatedUser.rows[0], round: roundResult.rows[0] };
    });

    res.status(201).json(payload);
  } catch (error) {
    next(error);
  }
});

router.post("/roll", requireUser, async (req, res, next) => {
  try {
    const roundId = Number(req.body.roundId);
    if (!Number.isInteger(roundId)) {
      const error = new Error("roundId is required");
      error.status = 400;
      throw error;
    }

    if (isMemoryMode()) {
      const round = getMutableRound(roundId, req.user.id);
      if (!round) {
        const error = new Error("Active round not found");
        error.status = 404;
        throw error;
      }

      const modeConfig = getModeConfig(round.game_mode);
      const rolls = rollForMode(modeConfig);
      const outcome = resolveRoll(rolls, round);

      if (outcome.status === "loss") {
        round.status = "lost";
        logEvent(round.id, rolls, 0, "loss");
        return res.json({
          roll: firstRollValue(rolls),
          rolls,
          outcome: "loss",
          round: publicRound(round),
          user: publicUser(getMutableUser(req.user.id)),
          nextPayout: 0
        });
      }

      logEvent(round.id, rolls, 0, "roll");
      return res.json({
        roll: firstRollValue(rolls),
        rolls,
        outcome: "win_continue",
        round: publicRound(round),
        nextPayout: Math.floor(round.bet_amount * getMultiplier(round.streak, round.game_mode))
      });
    }

    const payload = await withTransaction(async (client) => {
      const roundResult = await client.query(
        `SELECT id, user_id, bet_amount, streak, game_mode, dice_count, status
         FROM rounds
         WHERE id = $1 AND user_id = $2
         FOR UPDATE`,
        [roundId, req.user.id]
      );

      if (roundResult.rowCount === 0 || roundResult.rows[0].status !== "active") {
        const error = new Error("Active round not found");
        error.status = 404;
        throw error;
      }

      const round = roundResult.rows[0];
      const modeConfig = getModeConfig(round.game_mode);
      const rolls = rollForMode(modeConfig);
      const outcome = resolveRoll(rolls, round);

      if (outcome.status === "loss") {
        const updatedRound = await client.query(
          `UPDATE rounds
           SET status = 'lost', completed_at = NOW()
           WHERE id = $1
           RETURNING id, bet_amount, streak, game_mode, dice_count, status`,
          [round.id]
        );

        await client.query(
          "INSERT INTO game_logs (round_id, roll_result, roll_results, payout, event_type) VALUES ($1, $2, $3, 0, 'loss')",
          [round.id, firstRollValue(rolls), JSON.stringify(rolls)]
        );

        const user = await client.query(
          "SELECT id, username, balance FROM users WHERE id = $1",
          [req.user.id]
        );

        return {
          roll: firstRollValue(rolls),
          rolls,
          outcome: "loss",
          round: updatedRound.rows[0],
          user: user.rows[0],
          nextPayout: 0
        };
      }

      const updatedRound = await client.query(
        "UPDATE rounds SET streak = $1 WHERE id = $2 RETURNING id, bet_amount, streak, game_mode, dice_count, status",
        [round.streak, round.id]
      );

      await client.query(
        "INSERT INTO game_logs (round_id, roll_result, roll_results, payout, event_type) VALUES ($1, $2, $3, 0, 'roll')",
        [round.id, firstRollValue(rolls), JSON.stringify(rolls)]
      );

      const currentRound = updatedRound.rows[0];
      return {
        roll: firstRollValue(rolls),
        rolls,
        outcome: "win_continue",
        round: currentRound,
        nextPayout: Math.floor(
          Number(currentRound.bet_amount) * getMultiplier(Number(currentRound.streak), currentRound.game_mode)
        )
      };
    });

    res.json(payload);
  } catch (error) {
    next(error);
  }
});

router.post("/cashout", requireUser, async (req, res, next) => {
  try {
    const roundId = Number(req.body.roundId);
    if (!Number.isInteger(roundId)) {
      const error = new Error("roundId is required");
      error.status = 400;
      throw error;
    }

    if (isMemoryMode()) {
      const round = getMutableRound(roundId, req.user.id);
      if (!round) {
        const error = new Error("Active round not found");
        error.status = 404;
        throw error;
      }

      if (round.streak < 1) {
        const error = new Error("Cashout is available only after rolling a 6");
        error.status = 400;
        throw error;
      }

      const payout = Math.floor(round.bet_amount * getMultiplier(round.streak, round.game_mode));
      const user = getMutableUser(req.user.id);
      user.balance += payout;
      round.status = "cashed_out";
      state.rtp.totalPayout += payout;
      logEvent(round.id, null, payout, "cashout");

      res.json({
        payout,
        user: publicUser(user),
        round: publicRound(round)
      });
      return;
    }

    const payload = await withTransaction(async (client) => {
      const roundResult = await client.query(
        `SELECT id, user_id, bet_amount, streak, game_mode, dice_count, status
         FROM rounds
         WHERE id = $1 AND user_id = $2
         FOR UPDATE`,
        [roundId, req.user.id]
      );

      if (roundResult.rowCount === 0 || roundResult.rows[0].status !== "active") {
        const error = new Error("Active round not found");
        error.status = 404;
        throw error;
      }

      const round = roundResult.rows[0];
      if (Number(round.streak) < 1) {
        const error = new Error("Cashout is available only after rolling a 6");
        error.status = 400;
        throw error;
      }

      const payout = Math.floor(Number(round.bet_amount) * getMultiplier(Number(round.streak), round.game_mode));

      const updatedUser = await client.query(
        "UPDATE users SET balance = balance + $1 WHERE id = $2 RETURNING id, username, balance",
        [payout, req.user.id]
      );

      const updatedRound = await client.query(
        `UPDATE rounds
         SET status = 'cashed_out', completed_at = NOW()
         WHERE id = $1
         RETURNING id, bet_amount, streak, game_mode, dice_count, status`,
        [round.id]
      );

      await client.query(
        "INSERT INTO game_logs (round_id, roll_result, payout, event_type) VALUES ($1, NULL, $2, 'cashout')",
        [round.id, payout]
      );

      await client.query(
        "UPDATE rtp_stats SET total_payout = total_payout + $1 WHERE id = 1",
        [payout]
      );

      return {
        payout,
        user: updatedUser.rows[0],
        round: updatedRound.rows[0]
      };
    });

    res.json(payload);
  } catch (error) {
    next(error);
  }
});

module.exports = router;

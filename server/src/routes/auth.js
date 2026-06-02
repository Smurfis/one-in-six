const express = require("express");
const { pool } = require("../db/pool");
const { secureToken } = require("../engine/rng");
const { requireUser } = require("../middleware/auth");
const { createDemoUser, getActiveRound, isMemoryMode } = require("../memoryStore");

const router = express.Router();

router.post("/auth/demo", async (req, res, next) => {
  try {
    const requestedName = String(req.body.username || "demo").trim().slice(0, 32);
    const username = requestedName || "demo";

    if (isMemoryMode()) {
      res.json(createDemoUser(username));
      return;
    }

    const token = secureToken();

    const result = await pool.query(
      `INSERT INTO users (username, session_token)
       VALUES ($1, $2)
       ON CONFLICT (username)
       DO UPDATE SET session_token = EXCLUDED.session_token
       RETURNING id, username, balance, session_token`,
      [username, token]
    );

    res.json({ user: result.rows[0], sessionToken: result.rows[0].session_token });
  } catch (error) {
    next(error);
  }
});

router.get("/me", requireUser, async (req, res, next) => {
  try {
    if (isMemoryMode()) {
      res.json({
        user: req.user,
        activeRound: getActiveRound(req.user.id)
      });
      return;
    }

    const activeRound = await pool.query(
      `SELECT id, bet_amount, streak, game_mode, dice_count, status
       FROM rounds
       WHERE user_id = $1 AND status = 'active'
       ORDER BY created_at DESC
       LIMIT 1`,
      [req.user.id]
    );

    res.json({
      user: req.user,
      activeRound: activeRound.rows[0] || null
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

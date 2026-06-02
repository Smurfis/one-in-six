const express = require("express");
const { pool } = require("../db/pool");
const { getRtp, isMemoryMode } = require("../memoryStore");

const router = express.Router();

router.get("/rtp", async (_req, res, next) => {
  try {
    if (isMemoryMode()) {
      res.json(getRtp());
      return;
    }

    const result = await pool.query(
      "SELECT total_bet, total_payout FROM rtp_stats WHERE id = 1"
    );
    const stats = result.rows[0] || { total_bet: 0, total_payout: 0 };
    const totalBet = Number(stats.total_bet);
    const totalPayout = Number(stats.total_payout);

    res.json({
      totalBet,
      totalPayout,
      rtp: totalBet > 0 ? totalPayout / totalBet : 0,
      houseEdge: totalBet > 0 ? 1 - totalPayout / totalBet : 0
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

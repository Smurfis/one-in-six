const express = require("express");
const { requireUser } = require("../middleware/auth");
const { addCredits, isMemoryMode } = require("../memoryStore");

const router = express.Router();

router.post("/developer/credits", requireUser, async (req, res, next) => {
  try {
    if (!isMemoryMode()) {
      const error = new Error("Developer credits are available only in local test mode");
      error.status = 403;
      throw error;
    }

    const amount = Number(req.body.amount);
    if (!Number.isInteger(amount) || amount <= 0 || amount > 1000000) {
      const error = new Error("Credit amount must be a positive integer up to 1000000");
      error.status = 400;
      throw error;
    }

    res.json({ user: addCredits(req.user.id, amount) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

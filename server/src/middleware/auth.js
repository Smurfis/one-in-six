const { pool } = require("../db/pool");
const { getUserByToken, isMemoryMode } = require("../memoryStore");

async function requireUser(req, _res, next) {
  try {
    const token = req.header("X-Session-Token");
    if (!token) {
      const error = new Error("Missing session token");
      error.status = 401;
      throw error;
    }

    if (isMemoryMode()) {
      const user = getUserByToken(token);
      if (!user) {
        const error = new Error("Invalid session token");
        error.status = 401;
        throw error;
      }

      req.user = user;
      next();
      return;
    }

    const result = await pool.query(
      "SELECT id, username, balance FROM users WHERE session_token = $1",
      [token]
    );

    if (result.rowCount === 0) {
      const error = new Error("Invalid session token");
      error.status = 401;
      throw error;
    }

    req.user = result.rows[0];
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { requireUser };

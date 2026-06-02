const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const authRoutes = require("./routes/auth");
const developerRoutes = require("./routes/developer");
const gameRoutes = require("./routes/game");
const rtpRoutes = require("./routes/rtp");

function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
  app.use(express.json());
  app.use(morgan("dev"));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "one-in-six-api" });
  });

  app.use("/api", authRoutes);
  app.use("/api", developerRoutes);
  app.use("/api", gameRoutes);
  app.use("/api", rtpRoutes);

  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    res.status(status).json({
      error: status === 500 ? "Internal server error" : err.message
    });
  });

  return app;
}

module.exports = { createApp };

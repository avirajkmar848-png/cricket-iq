import "dotenv/config";
import express from "express";
import playerRoutes from "./routes/player_routes.js";
import leaderboardRoutes from "./routes/leaderboard_routes.js";
import matchupRoutes from "./routes/matchup_routes.js";
import compareRoutes from "./routes/compare_routes.js";
import referenceRoutes from "./routes/reference_routes.js";
import partnershipRoutes from "./routes/partnership_routes.js";
import teamRoutes from "./routes/team_routes.js";
import chaseRoutes from "./routes/chase_routes.js";
import recordsRoutes from "./routes/records_routes.js";
import seasonRoutes from "./routes/season_routes.js";
import matchRoutes from "./routes/match_routes.js";

const app = express();
const PORT = Number(process.env.PORT ?? 5000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", CLIENT_ORIGIN);
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }

  next();
});

app.get("/", (req, res) => {
  res.status(200).json({
    message: "Welcome to Cricket IQ API",
    status: "Server is running",
  });
});

app.use("/api/partnerships", partnershipRoutes);
app.use("/api/players", playerRoutes);
app.use("/api/leaderboards", leaderboardRoutes);
app.use("/api/matchups", matchupRoutes);
app.use("/api/compare", compareRoutes);
app.use("/api/reference", referenceRoutes);
app.use("/api/teams", teamRoutes);
app.use("/api/chases", chaseRoutes);
app.use("/api/records", recordsRoutes);
app.use("/api/seasons", seasonRoutes);
app.use("/api/matches", matchRoutes);

// Anything under /api that no route claimed is a JSON 404, not Express's HTML page.
app.use("/api", (_req, res) => {
  res.status(404).json({ success: false, message: "Endpoint not found" });
});

// Central error handler: 4 arguments, registered last.
app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    console.error(error);

    if (res.headersSent) {
  return _next(error);
}

    res.status(500).json({ success: false, message: "Internal server error" });
  },
);

app.listen(PORT, () => {
  console.log(`Cricket IQ server running at http://localhost:${PORT}`);
});
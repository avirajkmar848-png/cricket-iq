import { Router } from "express";

import { getPlayerById } from "../controllers/player_controller.js";
import {
  getPlayerProfileHandler,
  searchPlayersHandler,
} from "../controllers/stats_controller.js";
import {
  getBattingSplitsHandler,
  getBowlingSplitsHandler,
} from "../controllers/split_controller.js";
import {
  getBattersFacedHandler,
  getBowlersFacedHandler,
} from "../controllers/matchup_controller.js";
import { getPlayerListHandler } from "../controllers/reference_controller.js";
import {
  getSimilarBattersHandler,
  getSimilarBowlersHandler,
} from "../controllers/similar_controller.js";

const router = Router();

// Static routes must come BEFORE "/:id".
router.get("/search", searchPlayersHandler);
router.get("/browse", getPlayerListHandler);

router.get("/:id/profile", getPlayerProfileHandler);
router.get("/:id/splits/batting/:dimension", getBattingSplitsHandler);
router.get("/:id/splits/bowling/:dimension", getBowlingSplitsHandler);
router.get("/:id/matchups/bowlers", getBowlersFacedHandler);
router.get("/:id/matchups/batters", getBattersFacedHandler);
router.get("/:id/similar/batting", getSimilarBattersHandler);
router.get("/:id/similar/bowling", getSimilarBowlersHandler);

// Raw single-record read. The bulk list and every write route are gone:
// this API is read-only, and /profile is the shape the site consumes.
router.get("/:id", getPlayerById);

export default router;
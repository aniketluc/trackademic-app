import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  getSuggestions,
  getStats,
  handleConnect,
  handleRespond,
  getConnections,
} from "./network.controller.js";

const router: Router = Router();

router.get("/suggestions", requireAuth, getSuggestions);
router.get("/stats", requireAuth, getStats);
router.get("/connections", requireAuth, getConnections);
router.post("/connect/:userId", requireAuth, handleConnect);
router.post("/respond/:userId", requireAuth, handleRespond);

export default router;
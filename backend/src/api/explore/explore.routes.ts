import { Router } from "express";
import { explore, getTrending, getStats, getCollaborators } from "./explore.controller.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.middleware.js";

const router: Router = Router();

router.get("/", optionalAuth, explore);
router.get("/stats", optionalAuth, getStats);
router.get("/trending", optionalAuth, getTrending);
router.get("/collaborators", requireAuth, getCollaborators);

export default router;

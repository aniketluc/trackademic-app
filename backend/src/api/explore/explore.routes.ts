import { Router } from "express";
import { explore, getTrending, getStats } from "./explore.controller.js";
import { optionalAuth } from "../../middleware/auth.middleware.js";

const router: Router = Router();

router.get("/", optionalAuth, explore);
router.get("/stats", optionalAuth, getStats);
router.get("/trending", optionalAuth, getTrending);

export default router;

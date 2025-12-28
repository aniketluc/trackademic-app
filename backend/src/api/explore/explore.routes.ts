import { Router } from "express";
import { optionalAuth } from "../../middleware/auth.middleware.js";
import { explore, getTrending } from "./explore.controller.js";

const router: Router = Router();

router.get("/", optionalAuth, explore);
router.get("/trending", getTrending);

export default router;

import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { exportCV } from "./cv.controller.js";

const router: Router = Router();

router.get("/export", requireAuth, exportCV);

export default router;

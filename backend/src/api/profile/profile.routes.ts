import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { getMyProfileController } from "./profile.controller.js";

const router: Router = Router();

router.get("/me", requireAuth, getMyProfileController);

export default router;

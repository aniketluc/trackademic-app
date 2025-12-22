import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  getMyProfileController,
  getPublicProfileController,
} from "./profile.controller.js";

const router: Router = Router();

router.get("/me", requireAuth, getMyProfileController);
router.get("/:username", getPublicProfileController);

export default router;

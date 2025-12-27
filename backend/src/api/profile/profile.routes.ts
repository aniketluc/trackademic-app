import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { uploadAvatar } from "../../middleware/upload.middleware.js";
import {
  getMyProfileController,
  getPublicProfileController,
  updateAvatarController,
} from "./profile.controller.js";

const router: Router = Router();

router.get("/me", requireAuth, getMyProfileController);
router.post(
  "/avatar",
  requireAuth,
  uploadAvatar.single("image"),
  updateAvatarController
);
router.get("/:username", getPublicProfileController);

export default router;

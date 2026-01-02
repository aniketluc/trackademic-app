import { Router } from "express";
import { requireAuth, optionalAuth } from "../../middleware/auth.middleware.js";
import { uploadAvatar } from "../../middleware/upload.middleware.js";
import {
  getMyProfileController,
  getProfilePostsController,
  getPublicProfileController,
  updateAvatarController,
  updateProfileDetailsController,
} from "./profile.controller.js";

const router: Router = Router();

router.get("/me", requireAuth, getMyProfileController);
router.patch("/me", requireAuth, updateProfileDetailsController);
router.post(
  "/avatar",
  requireAuth,
  uploadAvatar.single("image"),
  updateAvatarController
);
router.get("/:username/posts", optionalAuth, getProfilePostsController);
router.get("/:username", optionalAuth, getPublicProfileController);

export default router;

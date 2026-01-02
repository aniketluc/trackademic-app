import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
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
router.get("/:username/posts", getProfilePostsController);
router.get("/:username", getPublicProfileController);

export default router;

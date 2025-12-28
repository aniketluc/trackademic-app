import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  getUserLikedPosts,
  getUserSavedPosts,
  handleToggleLike,
  handleToggleSave,
} from "./actions.controller.js";

const router: Router = Router();

router.post("/like/:postId", requireAuth, handleToggleLike);
router.post("/save/:postId", requireAuth, handleToggleSave);
router.get("/liked", requireAuth, getUserLikedPosts);
router.get("/saved", requireAuth, getUserSavedPosts);

export default router;

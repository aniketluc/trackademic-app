import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  analytics,
  like,
  save,
  unlike,
  unsave,
  viewPost,
} from "./analytics.controller.js";

const router: Router = Router();

router.post("/:postId/view", viewPost);
router.post("/:postId/like", requireAuth, like);
router.delete("/:postId/like", requireAuth, unlike);
router.post("/:postId/save", requireAuth, save);
router.delete("/:postId/save", requireAuth, unsave);
router.get("/:postId", requireAuth, analytics);

export default router;

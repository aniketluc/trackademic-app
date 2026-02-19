import { Router } from "express";
import { optionalAuth, requireAuth } from "../../middleware/auth.middleware.js";
import { upload } from "../../middleware/upload.middleware.js";
import {
  create,
  editPost,
  generateInsightsController,
  getById,
  handlePeerReview,
  handleViewPost,
  list,
  removePost,
} from "./posts.controller.js";

const router: Router = Router();

router.get("/", optionalAuth, list);
router.get("/:postId", optionalAuth, getById);
router.post("/:postId/view", optionalAuth, handleViewPost);
router.post("/:id/ai-summary", requireAuth, generateInsightsController);
router.post("/:postId/peer-review", requireAuth, handlePeerReview);
router.post("/", requireAuth, upload.array("files", 5), create);
router.put("/:postId", requireAuth, upload.array("files"), editPost);
router.delete("/:postId", requireAuth, removePost);

export default router;

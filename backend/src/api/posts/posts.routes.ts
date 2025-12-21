import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { upload } from "../../middleware/upload.middleware.js";
import { create, editPost, removePost } from "./posts.controller.js";

const router: Router = Router();

router.post("/", requireAuth, upload.array("files", 5), create);
router.put("/:postId", requireAuth, upload.array("files"), editPost);
router.delete("/:postId", requireAuth, removePost);

export default router;

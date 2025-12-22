import { Router } from "express";
import { requireAdmin } from "../../middleware/admin.middleware.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  approvePost,
  declinePost,
  listPendingPosts,
  reviewPost,
} from "./admin.controller.js";

const router: Router = Router();

router.use(requireAuth, requireAdmin);

router.get("/posts/pending", listPendingPosts);
// FIXME: review route not working
router.get("/posts/:postId", reviewPost);
router.post("/posts/:postId/approve", approvePost);
router.post("/posts/:postId/reject", declinePost);
// admin should also be able to ban/unban user
// get user lists
// seeing all the posts so that admin can delete a post later

export default router;

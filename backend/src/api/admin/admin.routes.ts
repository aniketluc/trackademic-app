import { Router } from "express";
import { requireAdmin } from "../../middleware/admin.middleware.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  analyzePost,
  approvePost,
  changePostVisibility,
  changeUserAvatar,
  changeUserRole,
  declinePost,
  deletePost,
  deleteUser,
  getStats,
  listAllPosts,
  listAllUsers,
  listPendingPosts,
  listUserPosts,
  reviewPost,
  toggleUserStatus,
  listAllEvents,
  createEventAdmin,
  deleteEventAdmin,
  exportSystemData,
} from "./admin.controller.js";

const router: Router = Router();

router.use(requireAuth, requireAdmin);

router.get("/export", exportSystemData);
router.get("/stats", getStats);
router.get("/users", listAllUsers);
router.get("/users/:userId/posts", listUserPosts);
router.delete("/users/:userId", deleteUser);
router.patch("/users/:userId/role", changeUserRole);
router.patch("/users/:userId/status", toggleUserStatus);
router.get("/users/:userId/avatar", changeUserAvatar);

router.get("/posts-pending-only", listPendingPosts);
router.get("/posts", listAllPosts);
router.get("/posts/:postId/analyze", analyzePost);
router.patch("/posts/:postId/visibility", changePostVisibility);
router.delete("/posts/:postId", deletePost);
router.get("/posts/:postId", reviewPost);
router.post("/posts/:postId/approve", approvePost);
router.post("/posts/:postId/reject", declinePost);

router.get("/events", listAllEvents);
router.post("/events", createEventAdmin);
router.delete("/events/:id", deleteEventAdmin);

export default router;
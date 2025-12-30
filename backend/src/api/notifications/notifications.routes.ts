import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  getMyNotifications,
  getMyUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notifications.controller.js";

const router: Router = Router();

router.get("/", requireAuth, getMyNotifications);
router.get("/unread-count", requireAuth, getMyUnreadCount);
router.post("/:id/read", requireAuth, markNotificationRead);
router.post("/read-all", requireAuth, markAllNotificationsRead);

export default router;

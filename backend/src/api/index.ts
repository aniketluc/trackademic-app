import { Router } from "express";
import adminRoutes from "./admin/admin.routes.js";
import actionsRoutes from "./actions/actions.routes.js";
import analyticsRoutes from "./analytics/analytics.routes.js";
import authRoutes from "./auth/auth.routes.js";
import cvRoutes from "./cv/cv.routes.js";
import exploreRoutes from "./explore/explore.routes.js";
import searchRoutes from "./search/search.routes.js";
import { messagesRoutes } from "./messages/messages.routes.js";
import networkRoutes from "./network/network.routes.js";
import notificationRoutes from "./notifications/notifications.routes.js";
import postRoutes from "./posts/posts.routes.js";
import profileRoutes from "./profile/profile.routes.js";
import eventsRoutes from "./events/events.routes.js";

const router: Router = Router();

router.use("/auth", authRoutes);
router.use("/posts", postRoutes);
router.use("/events", eventsRoutes);
router.use("/actions", actionsRoutes);
router.use("/explore", exploreRoutes);
router.use("/search", searchRoutes);
router.use("/admin", adminRoutes);
router.use("/profile", profileRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/cv", cvRoutes);
router.use("/network", networkRoutes);
router.use("/messages", messagesRoutes);
router.use("/notifications", notificationRoutes);

// Global Error Handler
router.use((err: any, req: any, res: any, next: any) => {
  console.error("Global Error Handler:", err);
  res.status(err.status || 500).json({
    message: err.message || "Internal Server Error",
    error: process.env.NODE_ENV === "development" ? err : {},
  });
});

export default router;

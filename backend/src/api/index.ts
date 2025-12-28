import { Router } from "express";
import adminRoutes from "./admin/admin.routes.js";
import actionsRoutes from "./actions/actions.routes.js";
import analyticsRoutes from "./analytics/analytics.routes.js";
import authRoutes from "./auth/auth.routes.js";
import cvRoutes from "./cv/cv.routes.js";
import exploreRoutes from "./explore/explore.routes.js";
import postRoutes from "./posts/posts.routes.js";
import profileRoutes from "./profile/profile.routes.js";

const router: Router = Router();

router.use("/auth", authRoutes);
router.use("/posts", postRoutes);
router.use("/actions", actionsRoutes);
router.use("/explore", exploreRoutes);
router.use("/admin", adminRoutes);
router.use("/profile", profileRoutes);
router.use("/analytics", analyticsRoutes);
router.use("/cv", cvRoutes);

export default router;

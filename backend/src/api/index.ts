import { Router } from "express";
import adminRoutes from "./admin/admin.routes.js";
import authRoutes from "./auth/auth.routes.js";
import exploreRoutes from "./explore/explore.routes.js";
import postRoutes from "./posts/posts.routes.js";
import profileRoutes from "./profile/profile.routes.js";

const router: Router = Router();

router.use("/auth", authRoutes);
router.use("/post", postRoutes);
router.use("/explore", exploreRoutes);
router.use("/admin", adminRoutes);
router.use("/profile", profileRoutes);

export default router;

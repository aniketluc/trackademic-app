import { Router } from "express";
import { requireAuth, optionalAuth } from "../../middleware/auth.middleware.js";
import { requireAdmin } from "../../middleware/admin.middleware.js";
import { create, list, remove } from "./events.controller.js";

const router: Router = Router();

router.get("/", optionalAuth, list);
router.post("/", requireAuth, requireAdmin, create);
router.delete("/:id", requireAuth, requireAdmin, remove);

export default router;

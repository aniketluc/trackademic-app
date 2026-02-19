import { Router } from "express";
import * as labsController from "./labs.controller.js";
import { optionalAuth, requireAuth } from "../../middleware/auth.middleware.js";

const router: Router = Router();

router.get("/", optionalAuth, labsController.list);
router.get("/:id", optionalAuth, labsController.getById);
router.post("/", requireAuth, labsController.create);
router.post("/:id/join", requireAuth, labsController.join);

export default router;

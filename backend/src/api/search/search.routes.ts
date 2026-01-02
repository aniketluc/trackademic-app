import { Router } from "express";
import { search } from "./search.controller.js";
import { optionalAuth } from "../../middleware/auth.middleware.js";

const router: Router = Router();

router.get("/", optionalAuth, search);

export default router;

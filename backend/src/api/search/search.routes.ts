import { Router } from "express";
import { search, semanticSearch } from "./search.controller.js";
import { optionalAuth } from "../../middleware/auth.middleware.js";

const router: Router = Router();

router.get("/", optionalAuth, search);
router.get("/semantic", optionalAuth, semanticSearch);

export default router;

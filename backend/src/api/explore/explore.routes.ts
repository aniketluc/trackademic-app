import { Router } from "express";
import { explore } from "./explore.controller.js";

const router: Router = Router();

router.get("/", explore);

export default router;

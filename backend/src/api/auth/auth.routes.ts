import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  login,
  me,
  register,
  resendVerification,
  verifyEmail,
} from "./auth.controller.js";

const router: Router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/me", requireAuth, me);
router.get("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerification);

export default router;

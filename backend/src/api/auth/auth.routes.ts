import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware.js";
import {
  authLimiter,
  emailRateLimiter,
} from "../../middleware/rate-limit.middleware.js";
import {
  login,
  me,
  register,
  resendVerification,
  verifyEmail,
} from "./auth.controller.js";

const router: Router = Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.get("/me", requireAuth, me);
router.get("/verify-email", authLimiter, verifyEmail);
router.post("/resend-verification", emailRateLimiter, resendVerification);

export default router;

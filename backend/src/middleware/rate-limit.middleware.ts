import { rateLimit } from "express-rate-limit";

// Strict limiter for auth endpoints (login, register, verify-email, resend-verification)
// Prevents brute-force attacks and email spamming
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10, // Limit each IP to 10 requests per `window` (here, per 15 minutes)
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  message: {
    message: "Too many attempts, please try again later.",
  },
});

// Very strict limiter for resend-verification specifically to prevent email bombing
export const emailRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  limit: 5, // Limit each IP to 5 email requests per hour
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: "Too many email requests, please try again later.",
  },
});

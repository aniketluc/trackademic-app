import crypto from "crypto";
import { and, eq, gt } from "drizzle-orm";
import { type Request, type Response } from "express";
import { db } from "../../db/index.js";
import { emailVerificationTokensTable } from "../../db/schema/email-verification.js";
import { usersTable } from "../../db/schema/users.js";
import { AuthRequest } from "../../middleware/auth.middleware.js";
import { signToken } from "../../utils/jwt.js";
import {
  authenticateUser,
  getUserById,
  registerUser,
  resendVerificationEmail,
} from "./auth.service.js";

export const register = async (req: Request, res: Response) => {
  try {
    const { username, name, email, password } = req.body;

    const user = await registerUser(username, name, email, password);

    res.status(201).json({
      id: user?.id,
      username: user?.username,
      email: user?.email,
    });
  } catch (error: any) {
    console.error("Registration error:", error);

    // Postgres unique violation (code 23505)
    // Drizzle might pass it directly, wrapped in nativeError, or in cause
    const errorCode = error.code || error.nativeError?.code || error.cause?.code;
    const errorDetail = error.detail || error.nativeError?.detail || error.cause?.detail || "";
    const errorMessage = error.message || "";

    if (errorCode === "23505") {
      const isUsername = errorDetail.includes("username") || errorMessage.includes("username");
      const field = isUsername ? "Username" : "Email";
      return res.status(409).json({ message: `${field} already exists` });
    }

    res.status(500).json({ 
      message: "Internal server error during registration",
      error: errorMessage,
    });
  }
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const result = await authenticateUser(email, password);

  if ("error" in result) {
    if (result.error === "EMAIL_NOT_VERIFIED") {
      return res.status(403).json({
        message: "Email not verified",
        code: "EMAIL_NOT_VERIFIED",
      });
    }

    if (result.error === "ACCOUNT_DELETED") {
      return res.status(403).json({
        message: "Your account has been deleted",
        code: "ACCOUNT_DELETED",
      });
    }

    return res.status(401).json({
      message: "Invalid credentials",
    });
  }

  const { user } = result;

  const token = signToken({
    id: user.id,
    role: user.role,
  });

  res.json({ token });
};

export const me = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const user = await getUserById(userId);
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  if (user.isDeleted) {
    return res.status(403).json({
      message: "Your account has been deleted",
      code: "ACCOUNT_DELETED",
    });
  }

  res.json(user);
};

export const verifyEmail = async (req: Request, res: Response) => {
  console.log("[API] Hit verifyEmail endpoint");
  const tokenRaw = req.query.token;
  console.log("[API] Received token raw:", tokenRaw);

  if (!tokenRaw || typeof tokenRaw !== "string") {
    return res.status(400).json({ message: "Invalid token" });
  }

  const token = tokenRaw.trim();
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  console.log("[API] Token hash:", tokenHash);

  const record = await db.query.emailVerificationTokensTable.findFirst({
    where: and(
      eq(emailVerificationTokensTable.tokenHash, tokenHash),
      gt(emailVerificationTokensTable.expiresAt, new Date())
    ),
  });

  if (!record) {
    console.log("[API] No valid record found for hash");
    return res.status(400).json({
      message: "Token expired or invalid",
    });
  }

  console.log("[API] Record found, verifying user:", record.userId);

  await db.transaction(async (tx) => {
    await tx
      .update(usersTable)
      .set({ isEmailVerified: true })
      .where(eq(usersTable.id, record.userId));

    await tx
      .delete(emailVerificationTokensTable)
      .where(eq(emailVerificationTokensTable.id, record.id));
  });

  console.log("[API] Verification successful");
  res.json({ message: "Email verified successfully" });
};

export const resendVerification = async (req: Request, res: Response) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  try {
    await resendVerificationEmail(email);
    console.log(`[RESEND] Verification email sent successfully to ${email}`);
  } catch (emailError) {
    console.error("[RESEND] Verification email failed:", emailError);
    // Don't reveal if email exists or specific error, but return success to prevent enumeration
    // The real error is logged for debugging
  }

  // IMPORTANT: do NOT reveal if email exists or if there was an error
  // This prevents email enumeration attacks
  res.json({
    message: "If this email exists, a verification link has been sent",
  });
};

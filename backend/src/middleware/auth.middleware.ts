import "dotenv/config";
import { eq } from "drizzle-orm";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { db } from "../db/index.js";
import { usersTable } from "../db/schema/users.js";

export interface AuthRequest extends Request {
  user?: {
    id: number;
  };
}

export const requireAuth = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const header = req.headers.authorization;

  if (!header)
    return res.status(401).json({ message: "Missing authorization header" });

  const token = header.split(" ")[1];
  if (!token)
    return res.status(401).json({ message: "Invalid authorization format" });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: number;
    };
    (req as any).user = payload;

    // Update last active (fire-and-forget)
    db.update(usersTable)
      .set({ lastActiveAt: new Date() })
      .where(eq(usersTable.id, payload.id))
      .then(() => {})
      .catch((err) => console.error("Failed to update lastActiveAt", err));

    next();
  } catch {
    res.status(403).json({ message: "Invalid or expired token" });
  }
};

export const optionalAuth = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const header = req.headers.authorization;
  if (!header) return next();

  const token = header.split(" ")[1];
  if (!token) return next();

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: number;
    };
    (req as any).user = payload;
  } catch {
    // ignore
  }
  next();
};

export const authenticate = requireAuth;

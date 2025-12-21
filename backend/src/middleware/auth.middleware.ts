import "dotenv/config";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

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
    return res.send(401).json({ message: "Invalid authorization format" });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: number;
    };
    (req as any).user = payload;

    next();
  } catch {
    res.send(403).json({ message: "Invalid or expired token" });
  }
};

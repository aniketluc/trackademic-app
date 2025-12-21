import { type Request, type Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware.js";
import { signToken } from "../../utils/jwt.js";
import { authenticateUser, getUserById, registerUser } from "./auth.service.js";

export const register = async (req: Request, res: Response) => {
  const { username, name, email, password } = req.body;

  const user = await registerUser(username, name, email, password);

  res.status(201).json({
    id: user?.id,
    username: user?.username,
    email: user?.email,
  });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  const user = await authenticateUser(email, password);

  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  const token = signToken({ id: user.id, role: user.role });

  console.log("Generated token", token);
  console.log("User found ", user);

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

  res.json(user);
};

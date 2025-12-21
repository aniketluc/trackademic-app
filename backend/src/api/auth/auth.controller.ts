import { type Request, type Response } from "express";
import { signToken } from "../../utils/jwt.js";
import { authenticateUser, registerUser } from "./auth.service.js";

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

  const token = signToken({ id: user.id });

  console.log("Generated token", token);
  console.log("User found ", user);

  res.json({ token });
};

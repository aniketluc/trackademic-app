import { Request, Response } from "express";
import { getMyProfile, getPublicProfile } from "./profile.service.js";

export const getMyProfileController = async (req: Request, res: Response) => {
  const userId = (req as any).user.id;

  const profile = await getMyProfile(userId);

  res.json(profile);
};

export const getPublicProfileController = async (
  req: Request,
  res: Response
) => {
  try {
    const { username } = req.params;

    if (!username) {
      return res.status(400).json({
        message: "Username is required",
      });
    }

    const profile = await getPublicProfile(username);

    res.json(profile);
  } catch (err) {
    res.status(404).json({ message: "User not found" });
  }
};

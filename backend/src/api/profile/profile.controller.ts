import { Request, Response } from "express";
import { getMyProfile } from "./profile.service.js";

export const getMyProfileController = async (req: Request, res: Response) => {
  const userId = (req as any).user.id;

  const profile = await getMyProfile(userId);

  res.json(profile);
};

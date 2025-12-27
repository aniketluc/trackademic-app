import { Request, Response } from "express";
import {
  getMyProfile,
  getPublicProfile,
  updateProfileImage,
} from "./profile.service.js";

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

export const updateAvatarController = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const file = req.file as any; // multer-s3 adds location to file object

    if (!file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const updatedUser = await updateProfileImage(userId, file.location);

    res.json(updatedUser);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update avatar" });
  }
};

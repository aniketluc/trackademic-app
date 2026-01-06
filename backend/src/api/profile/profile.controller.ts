import { Request, Response } from "express";
import {
  getMyProfile,
  getPublicProfile,
  getProfilePosts,
  updateProfileDetails,
  updateProfileImage,
} from "./profile.service.js";
import { uploadFileToS3 } from "../../utils/s3.js";

export const getMyProfileController = async (req: Request, res: Response) => {
  const userId = (req as any).user.id;

  const profile = await getMyProfile(userId);

  res.json(profile);
};

export const getProfilePostsController = async (req: Request, res: Response) => {
  try {
    let { username } = req.params;
    if (username?.startsWith("@")) {
      username = username.substring(1);
    }
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const currentUserId = (req as any).user?.id;

    if (!username) {
      return res.status(400).json({ message: "Username is required" });
    }

    const posts = await getProfilePosts(username, page, limit, currentUserId);
    res.json(posts);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const getPublicProfileController = async (
  req: Request,
  res: Response
) => {
  try {
    let { username } = req.params;
    if (username?.startsWith("@")) {
      username = username.substring(1);
    }
    const userId = (req as any).user?.id;

    if (!username) {
      return res.status(400).json({
        message: "Username is required",
      });
    }

    const profile = await getPublicProfile(username, userId);

    res.json(profile);
  } catch (err) {
    res.status(404).json({ message: "User not found" });
  }
};

export const updateProfileDetailsController = async (req: Request, res: Response) => {
    try {
        const userId = (req as any).user.id;
        const { name, headline, bio, location, department, links } = req.body;

        const updated = await updateProfileDetails(userId, {
            name,
            headline,
            bio,
            location,
            department,
            links
        });
        res.json(updated);
    } catch (err: any) {
        console.error("Error updating profile:", err);
        res.status(500).json({ message: "Failed to update profile", error: err.message });
    }
}

export const updateAvatarController = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const file = req.file as Express.Multer.File;

    if (!file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    // 1. Upload to S3
    const { location } = await uploadFileToS3(file, "avatars");

    // 2. Update database and handle old image deletion
    const updatedUser = await updateProfileImage(userId, location);

    res.json(updatedUser);
  } catch (err: any) {
    console.error("Avatar update error:", err);
    res.status(500).json({ message: "Failed to update avatar", error: err.message });
  }
};

import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware.js";
import {
  getLikedPosts,
  getSavedPosts,
  toggleLike,
  toggleSave,
} from "./actions.service.js";

export const handleToggleLike = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const postId = Number(req.params.postId);

  const result = await toggleLike(postId, userId);
  res.json(result);
};

export const handleToggleSave = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const postId = Number(req.params.postId);

  const result = await toggleSave(postId, userId);
  res.json(result);
};

export const getUserLikedPosts = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const posts = await getLikedPosts(userId);
  res.json(posts);
};

export const getUserSavedPosts = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const posts = await getSavedPosts(userId);
  res.json(posts);
};

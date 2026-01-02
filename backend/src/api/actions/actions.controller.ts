import { Response, Request } from "express";
import { AuthRequest } from "../../middleware/auth.middleware.js";
import {
  getLikedPosts,
  getSavedPosts,
  toggleLike,
  toggleSave,
} from "./actions.service.js";
import { getPostStats } from "../posts/posts.service.js";
import { getIO } from "../../utils/socket-emitter.js";

export const handleToggleLike = async (req: Request, res: Response) => {
  try {
    const postId = req.params.postId;
    const userId = (req as any).user.id;
    const result = await toggleLike(postId, userId);
    
    // Fetch updated stats and emit
    const stats = await getPostStats(postId);
    getIO()?.emit("post:stats:updated", { postId, stats });

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const handleToggleSave = async (req: Request, res: Response) => {
  try {
    const postId = req.params.postId;
    const userId = (req as any).user.id;
    const result = await toggleSave(postId, userId);

    // Fetch updated stats and emit
    const stats = await getPostStats(postId);
    getIO()?.emit("post:stats:updated", { postId, stats });

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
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

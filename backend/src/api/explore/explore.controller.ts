import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware.js";
import { getExplorePosts, getTrendingPost } from "./explore.service.js";

export const explore = async (req: AuthRequest, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const userId = req.user?.id;

    const posts = await getExplorePosts(page, limit, userId);

    res.json(posts);
  } catch (err: any) {
    console.error("Explore error:", err);
    res.status(500).json({ message: err.message });
  }
};

export const getTrending = async (req: AuthRequest, res: Response) => {
  try {
    const post = await getTrendingPost();
    res.json(post || null);
  } catch (err: any) {
    console.error("Trending error:", err);
    res.status(500).json({ message: err.message });
  }
};

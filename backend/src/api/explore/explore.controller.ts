import { Response } from "express";
import { AuthRequest } from "../../middleware/auth.middleware.js";
import { getExplorePosts, getTrendingPost } from "./explore.service.js";

export const explore = async (req: AuthRequest, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const userId = req.user?.id;

  const posts = await getExplorePosts(page, limit, userId);

  res.json(posts);
};

export const getTrending = async (req: AuthRequest, res: Response) => {
  const post = await getTrendingPost();
  res.json(post);
};

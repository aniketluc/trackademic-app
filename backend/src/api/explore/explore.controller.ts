import { Request, Response } from "express";
import { getExplorePosts } from "./explore.service.js";

export const explore = async (req: Request, res: Response) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 10);

  const posts = await getExplorePosts(page, limit);

  res.json({
    page,
    limit,
    count: posts.length,
    posts,
  });
};

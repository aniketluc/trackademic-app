import { Request, Response } from "express";
import {
  getPostAnalytics,
  likePost,
  savePost,
  trackView,
  unlikePost,
  unsavePost,
} from "./analytics.service.js";

export const viewPost = async (req: Request, res: Response) => {
  const postId = Number(req.params.postId);
  const userId = (req as any).user?.id;
  const ip = req.ip;

  await trackView(postId, userId, ip);
  res.sendStatus(204);
};

export const like = async (req: Request, res: Response) => {
  await likePost(Number(req.params.postId), (req as any).user.id);
  res.sendStatus(204);
};

export const unlike = async (req: Request, res: Response) => {
  await unlikePost(Number(req.params.postId), (req as any).user.id);
  res.sendStatus(204);
};

export const save = async (req: Request, res: Response) => {
  await savePost(Number(req.params.postId), (req as any).user.id);
  res.sendStatus(204);
};

export const unsave = async (req: Request, res: Response) => {
  await unsavePost(Number(req.params.postId), (req as any).user.id);
  res.sendStatus(204);
};

export const analytics = async (req: Request, res: Response) => {
  const data = await getPostAnalytics(Number(req.params.postId));
  res.json(data);
};

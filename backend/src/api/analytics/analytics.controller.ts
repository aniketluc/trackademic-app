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
  const postId = req.params.postId as string;
  const userId = (req as any).user?.id as string;
  const ip = req.ip;

  await trackView(postId, userId, ip);
  res.sendStatus(204);
};

export const like = async (req: Request, res: Response) => {
  await likePost(req.params.postId as string, (req as any).user.id);
  res.sendStatus(204);
};

export const unlike = async (req: Request, res: Response) => {
  await unlikePost(req.params.postId as string, (req as any).user.id);
  res.sendStatus(204);
};

export const save = async (req: Request, res: Response) => {
  await savePost(req.params.postId as string, (req as any).user.id);
  res.sendStatus(204);
};

export const unsave = async (req: Request, res: Response) => {
  await unsavePost(req.params.postId as string, (req as any).user.id);
  res.sendStatus(204);
};

export const analytics = async (req: Request, res: Response) => {
  const data = await getPostAnalytics(req.params.postId as string);
  res.json(data);
};

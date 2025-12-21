import { Request, Response } from "express";
import {
  getPendingPosts,
  getPostForReview,
  rejectPost,
  verifyPost,
} from "./admin.service.js";

export const listPendingPosts = async (_: Request, res: Response) => {
  const posts = await getPendingPosts();
  res.json(posts);
};

export const reviewPost = async (req: Request, res: Response) => {
  const postId = Number(req.params.postId);
  const post = await getPostForReview(postId);
  res.json(post);
};

export const approvePost = async (req: Request, res: Response) => {
  const postId = Number(req.params.postId);
  const post = await verifyPost(postId);
  res.json(post);
};

export const declinePost = async (req: Request, res: Response) => {
  const postId = Number(req.params.postId);
  const { reason } = req.body;

  const post = await rejectPost(postId, reason);
  res.json(post);
};

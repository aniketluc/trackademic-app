import { eq } from "drizzle-orm";
import type { Request, Response } from "express";
import { db } from "../../db/index.js";
import { usersTable } from "../../db/schema/users.js";
import { getIO } from "../../utils/socket-emitter.js";
import {
  createPost,
  deletePost,
  generateAndStorePostInsights,
  getPeerReview,
  getPostById,
  getPosts,
  getPostStats,
  recordView,
  updatePost,
} from "./posts.service.js";

export const list = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const userId = (req as any).user?.id;

    const result = await getPosts(page, limit, userId);
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const handlePeerReview = async (req: Request, res: Response) => {
  try {
    const { postId } = req.params;
    if (!postId) {
      return res.status(400).json({ message: "Post ID is required" });
    }

    const review = await getPeerReview(postId);
    res.json(review);
  } catch (err: any) {
    console.error("Peer Review Controller Error:", err);
    res.status(500).json({ message: err.message });
  }
};

export const getById = async (req: Request, res: Response) => {
  try {
    const { postId } = req.params;
    if (!postId) {
      return res.status(400).json({ message: "Post ID is required" });
    }

    const userId = (req as any).user?.id; // Optional auth

    const post = await getPostById(postId, userId);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }
    res.json(post);
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const handleViewPost = async (req: Request, res: Response) => {
  try {
    const { postId } = req.params;
    if (!postId) {
      return res.status(400).json({ message: "Post ID is required" });
    }
    const userId = (req as any).user?.id; // Optional auth

    // Basic IP logging for anonymous views
    const ipAddress = req.ip;

    const recorded = await recordView(postId, userId, ipAddress);

    if (recorded) {
      // Fetch updated stats and emit
      const stats = await getPostStats(postId);
      getIO()?.emit("post:stats:updated", { postId, stats });
    }

    res.status(200).json({ message: "View recorded" });
  } catch (err: any) {
    res.status(500).json({ message: err.message });
  }
};

export const create = async (req: Request, res: Response) => {
  const userId = (req as any).user?.id;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const user = await db.query.usersTable.findFirst({
    where: eq(usersTable.id, userId),
  });

  if (!user || !user.isEmailVerified) {
    return res.status(403).json({
      message: "Only verified users can create posts",
    });
  }

  const { title, description, type, visibility } = req.body;

  if (!title || !type) {
    return res.status(400).json({ message: "Missing required fields" });
  }

  const files = (req.files as Express.Multer.File[]) || [];

  const post = await createPost(
    user.id,
    { title, description, type, visibility },
    files
  );

  // Re-fetch to get author details and default stats for the feed
  const fullPost = await getPostById(post.id);

  try {
    getIO()?.emit("post:created", fullPost);
  } catch (err) {
    console.error("Socket emit error:", err);
  }

  res.status(201).json(post);
};

export const editPost = async (req: Request, res: Response) => {
  try {
    const postId = req.params.postId as string;
    const userId = (req as any).user.id as string;

    const files = (req.files as Express.Multer.File[]) || [];

    const post = await updatePost(
      postId,
      userId,
      req.body,
      files
    );

    res.json(post);
  } catch (err: any) {
    res.status(403).json({ message: err.message });
  }
};

export const removePost = async (req: Request, res: Response) => {
  try {
    const postId = req.params.postId as string;

    const userId = (req as any).user.id as string;

    await deletePost(postId, userId);

    res.status(204).send();
  } catch (err: any) {
    res.status(403).json({ message: err.message });
  }
};

export const generateInsightsController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id: postId } = req.params;

    if (!postId) {
      return res.status(400).json({ message: "Post ID is required" });
    }

    const insights = await generateAndStorePostInsights(postId, true);

    res.json(insights);
  } catch (error: any) {
    console.error("Error in generateInsightsController:", error);

    res.status(500).json({
      message: "Failed to generate AI insights",
      error: error.message,
    });
  }
};
